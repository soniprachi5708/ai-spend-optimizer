export type QualityTier = 'frontier' | 'balanced' | 'fast';
export type UseCase = 'chat' | 'coding' | 'summarization' | 'classification' | 'rag' | 'reasoning';

export interface LLMModel {
  id: string;
  name: string;
  provider: 'OpenAI' | 'Anthropic' | 'Google' | 'Mistral' | 'DeepSeek' | 'Groq / Together';
  tier: QualityTier;
  inputPricePer1M: number;   // USD per 1M input tokens
  outputPricePer1M: number;  // USD per 1M output tokens
  cachedInputDiscount: number; // e.g., 0.50 means 50% off cached input tokens
  batchDiscount: number;       // e.g., 0.50 means 50% off batch requests
  bestFor: UseCase[];
  isOpenWeight?: boolean;
}

export const LLM_MODELS: LLMModel[] = [
  // 1. OpenAI
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'OpenAI',
    tier: 'frontier',
    inputPricePer1M: 2.50,
    outputPricePer1M: 10.00,
    cachedInputDiscount: 0.50,
    batchDiscount: 0.50,
    bestFor: ['chat', 'coding', 'summarization', 'rag', 'reasoning'],
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o mini',
    provider: 'OpenAI',
    tier: 'fast',
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.60,
    cachedInputDiscount: 0.50,
    batchDiscount: 0.50,
    bestFor: ['chat', 'classification', 'summarization', 'rag'],
  },
  {
    id: 'o3-mini',
    name: 'o3-mini',
    provider: 'OpenAI',
    tier: 'frontier',
    inputPricePer1M: 1.10,
    outputPricePer1M: 4.40,
    cachedInputDiscount: 0.50,
    batchDiscount: 0.50,
    bestFor: ['coding', 'reasoning'],
  },

  // 2. Anthropic
  {
    id: 'claude-3-5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    tier: 'frontier',
    inputPricePer1M: 3.00,
    outputPricePer1M: 15.00,
    cachedInputDiscount: 0.90,
    batchDiscount: 0.50,
    bestFor: ['coding', 'chat', 'rag', 'reasoning'],
  },
  {
    id: 'claude-3-5-haiku',
    name: 'Claude 3.5 Haiku',
    provider: 'Anthropic',
    tier: 'fast',
    inputPricePer1M: 0.80,
    outputPricePer1M: 4.00,
    cachedInputDiscount: 0.90,
    batchDiscount: 0.50,
    bestFor: ['chat', 'classification', 'summarization', 'coding'],
  },

  // 3. Google Gemini
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    provider: 'Google',
    tier: 'frontier',
    inputPricePer1M: 1.25,
    outputPricePer1M: 5.00,
    cachedInputDiscount: 0.75,
    batchDiscount: 0.50,
    bestFor: ['rag', 'summarization', 'coding', 'reasoning'],
  },
  {
    id: 'gemini-2.0-flash',
    name: 'Gemini 2.0 Flash',
    provider: 'Google',
    tier: 'fast',
    inputPricePer1M: 0.10,
    outputPricePer1M: 0.40,
    cachedInputDiscount: 0.75,
    batchDiscount: 0.50,
    bestFor: ['chat', 'classification', 'summarization', 'rag', 'coding'],
  },

  // 4. Mistral AI
  {
    id: 'mistral-large-latest',
    name: 'Mistral Large',
    provider: 'Mistral',
    tier: 'frontier',
    inputPricePer1M: 2.00,
    outputPricePer1M: 6.00,
    cachedInputDiscount: 0.0,
    batchDiscount: 0.50,
    bestFor: ['coding', 'reasoning', 'chat', 'rag'],
  },
  {
    id: 'mistral-small-latest',
    name: 'Mistral Small',
    provider: 'Mistral',
    tier: 'fast',
    inputPricePer1M: 0.10,
    outputPricePer1M: 0.30,
    cachedInputDiscount: 0.0,
    batchDiscount: 0.50,
    bestFor: ['classification', 'chat', 'summarization'],
  },

  // 5. DeepSeek
  {
    id: 'deepseek-chat',
    name: 'DeepSeek V3',
    provider: 'DeepSeek',
    tier: 'balanced',
    inputPricePer1M: 0.27,
    outputPricePer1M: 1.10,
    cachedInputDiscount: 0.74,
    batchDiscount: 0.0,
    bestFor: ['chat', 'coding', 'summarization', 'rag'],
    isOpenWeight: true,
  },
  {
    id: 'deepseek-reasoner',
    name: 'DeepSeek R1',
    provider: 'DeepSeek',
    tier: 'frontier',
    inputPricePer1M: 0.55,
    outputPricePer1M: 2.19,
    cachedInputDiscount: 0.75,
    batchDiscount: 0.0,
    bestFor: ['reasoning', 'coding'],
    isOpenWeight: true,
  },

  // 6. Groq / Together (Open-Weight Hosting)
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B (Groq)',
    provider: 'Groq / Together',
    tier: 'balanced',
    inputPricePer1M: 0.59,
    outputPricePer1M: 0.79,
    cachedInputDiscount: 0.0,
    batchDiscount: 0.0,
    bestFor: ['chat', 'coding', 'summarization', 'rag'],
    isOpenWeight: true,
  },
  {
    id: 'llama-3.1-8b-instant',
    name: 'Llama 3.1 8B (Groq)',
    provider: 'Groq / Together',
    tier: 'fast',
    inputPricePer1M: 0.05,
    outputPricePer1M: 0.08,
    cachedInputDiscount: 0.0,
    batchDiscount: 0.0,
    bestFor: ['classification', 'chat', 'summarization'],
    isOpenWeight: true,
  },
  {
    id: 'qwen-2.5-72b-instruct',
    name: 'Qwen 2.5 72B (Together)',
    provider: 'Groq / Together',
    tier: 'balanced',
    inputPricePer1M: 0.90,
    outputPricePer1M: 0.90,
    cachedInputDiscount: 0.0,
    batchDiscount: 0.0,
    bestFor: ['coding', 'reasoning', 'chat'],
    isOpenWeight: true,
  },
];