import { GoogleGenerativeAI } from '@google/generative-ai';
import { WorkloadInput } from './costEngine';

export const SYSTEM_PROMPT = `You are a structured workload parser for an LLM Cost Optimizer.
Convert the user's plain-English description into a valid JSON object matching this exact schema:
{
  "currentModelId": one of ["gpt-4o", "gpt-4o-mini", "o3-mini", "claude-3-5-sonnet", "claude-3-5-haiku", "gemini-1.5-pro", "gemini-2.0-flash", "mistral-large-latest", "mistral-small-latest", "deepseek-chat", "deepseek-reasoner", "llama-3.3-70b-versatile", "llama-3.1-8b-instant", "qwen-2.5-72b-instruct"],
  "monthlyRequests": number (default 10000 if unspecified),
  "avgInputTokens": number (default 600 if unspecified),
  "avgOutputTokens": number (default 300 if unspecified),
  "useCase": one of ["chat", "coding", "summarization", "classification", "rag", "reasoning"],
  "qualityRequirement": one of ["frontier", "balanced", "fast"],
  "cacheablePromptRatio": number between 0 and 1 (default 0.5),
  "isBatchEligible": boolean (true if async/background/offline, false if real-time chat)
}
Return ONLY raw JSON without markdown fences or extra commentary.`;

// Deterministic fallback parser if API key is missing or quota exceeded
export function fallbackParseWorkload(text: string): WorkloadInput {
  const lower = text.toLowerCase();

  let currentModelId = 'gpt-4o';
  if (lower.includes('gpt-4o-mini') || lower.includes('4o mini')) currentModelId = 'gpt-4o-mini';
  else if (lower.includes('claude') && lower.includes('haiku')) currentModelId = 'claude-3-5-haiku';
  else if (lower.includes('claude') || lower.includes('sonnet')) currentModelId = 'claude-3-5-sonnet';
  else if (lower.includes('gemini') && lower.includes('pro')) currentModelId = 'gemini-1.5-pro';
  else if (lower.includes('gemini') || lower.includes('flash')) currentModelId = 'gemini-2.0-flash';
  else if (lower.includes('deepseek')) currentModelId = 'deepseek-chat';
  else if (lower.includes('llama')) currentModelId = 'llama-3.3-70b-versatile';
  else if (lower.includes('mistral')) currentModelId = 'mistral-large-latest';

  // Extract numbers like "40k", "100,000", "2m"
  let monthlyRequests = 25000;
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k\b/);
  const mMatch = lower.match(/(\d+(?:\.\d+)?)\s*m\b/);
  const numMatch = lower.match(/(\d{4,9})/);
  if (mMatch) monthlyRequests = Math.round(parseFloat(mMatch[1]) * 1_000_000);
  else if (kMatch) monthlyRequests = Math.round(parseFloat(kMatch[1]) * 1_000);
  else if (numMatch) monthlyRequests = parseInt(numMatch[1], 10);

  let useCase: WorkloadInput['useCase'] = 'chat';
  if (lower.includes('code') || lower.includes('coding') || lower.includes('developer')) useCase = 'coding';
  else if (lower.includes('summar')) useCase = 'summarization';
  else if (lower.includes('classif') || lower.includes('tag')) useCase = 'classification';
  else if (lower.includes('rag') || lower.includes('doc') || lower.includes('search')) useCase = 'rag';
  else if (lower.includes('reason') || lower.includes('math')) useCase = 'reasoning';

  const qualityRequirement: WorkloadInput['qualityRequirement'] =
    lower.includes('cheap') || lower.includes('fast') || lower.includes('simple')
      ? 'fast'
      : lower.includes('best') || lower.includes('high') || lower.includes('frontier')
      ? 'frontier'
      : 'balanced';

  const isBatchEligible = lower.includes('batch') || lower.includes('async') || lower.includes('nightly') || lower.includes('offline');

  return {
    currentModelId,
    monthlyRequests,
    avgInputTokens: 700,
    avgOutputTokens: 350,
    useCase,
    qualityRequirement,
    cacheablePromptRatio: 0.5,
    isBatchEligible,
  };
}

export async function parsePlainEnglishWorkload(promptText: string): Promise<{
  workload: WorkloadInput;
  source: 'gemini' | 'fallback';
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return { workload: fallbackParseWorkload(promptText), source: 'fallback' };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    const result = await model.generateContent(`${SYSTEM_PROMPT}\n\nUser input: "${promptText}"`);
    const raw = result.response.text().replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw) as WorkloadInput;
    return { workload: parsed, source: 'gemini' };
  } catch (error) {
    console.warn('LLM parse failed, using deterministic fallback:', error);
    return { workload: fallbackParseWorkload(promptText), source: 'fallback' };
  }
}