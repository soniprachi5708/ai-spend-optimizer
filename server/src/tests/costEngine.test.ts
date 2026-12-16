import { describe, it, expect } from 'vitest';
import { LLM_MODELS } from '../data/models';
import {
  calculateRawMonthlyCost,
  evaluateModelWithStrategies,
  analyzeWorkload,
} from '../services/costEngine';

describe('LLM Cost Engine Suite', () => {
  const gpt4o = LLM_MODELS.find((m) => m.id === 'gpt-4o')!;
  const geminiFlash = LLM_MODELS.find((m) => m.id === 'gemini-2.0-flash')!;
  const claudeSonnet = LLM_MODELS.find((m) => m.id === 'claude-3-5-sonnet')!;

  it('1. calculates exact monthly raw cost for GPT-4o', () => {
    // 1M input ($2.50) + 1M output ($10.00) = $12.50
    const cost = calculateRawMonthlyCost(gpt4o, 1000, 1000, 1000);
    expect(cost).toBe(12.5);
  });

  it('2. returns zero cost when monthly requests are zero', () => {
    const cost = calculateRawMonthlyCost(gpt4o, 0, 1000, 500);
    expect(cost).toBe(0);
  });

  it('3. handles negative token counts safely without negative cost', () => {
    const cost = calculateRawMonthlyCost(gpt4o, 1000, -500, -200);
    expect(cost).toBe(0);
  });

  it('4. applies prompt caching discount accurately for Anthropic models', () => {
    // Base: 1M input ($3.00) + 0 output = $3.00. With 100% cache ratio & 90% discount -> $0.30
    const { breakdown } = evaluateModelWithStrategies(claudeSonnet, 3.0, {
      currentModelId: 'claude-3-5-sonnet',
      monthlyRequests: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      useCase: 'coding',
      qualityRequirement: 'frontier',
      cacheablePromptRatio: 1.0,
      isBatchEligible: false,
    });
    expect(breakdown.afterCachingCost).toBe(0.3);
  });

  it('5. applies 50% Batch API discount when workload is batch eligible', () => {
    const { breakdown } = evaluateModelWithStrategies(gpt4o, 12.5, {
      currentModelId: 'gpt-4o',
      monthlyRequests: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 1000,
      useCase: 'summarization',
      qualityRequirement: 'frontier',
      cacheablePromptRatio: 0,
      isBatchEligible: true,
    });
    expect(breakdown.afterBatchingCost).toBe(6.25);
  });

  it('6. applies smart query routing for balanced/frontier chat workloads', () => {
    const { breakdown, strategies } = evaluateModelWithStrategies(gpt4o, 125.0, {
      currentModelId: 'gpt-4o',
      monthlyRequests: 10000,
      avgInputTokens: 1000,
      avgOutputTokens: 1000,
      useCase: 'chat',
      qualityRequirement: 'frontier',
      cacheablePromptRatio: 0,
      isBatchEligible: false,
    });
    expect(strategies.some((s) => s.includes('Smart Query Routing'))).toBe(true);
    expect(breakdown.finalMonthlyCost).toBeLessThan(125.0);
  });

  it('7. respects frontier quality requirement and excludes fast-only models', () => {
    const result = analyzeWorkload({
      currentModelId: 'gpt-4o',
      monthlyRequests: 50000,
      avgInputTokens: 800,
      avgOutputTokens: 400,
      useCase: 'reasoning',
      qualityRequirement: 'frontier',
    });
    const hasFastOnly = result.topRecommendations.some((r) => r.model.tier === 'fast');
    expect(hasFastOnly).toBe(false);
  });

  it('8. recommends cheaper fast models when fast quality tier is acceptable', () => {
    const result = analyzeWorkload({
      currentModelId: 'gpt-4o',
      monthlyRequests: 100000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      useCase: 'classification',
      qualityRequirement: 'fast',
    });
    expect(result.topRecommendations[0].breakdown.savingsPercentage).toBeGreaterThan(80);
  });

  it('9. calculates annual savings as exactly 12x monthly savings', () => {
    const result = analyzeWorkload({
      currentModelId: 'claude-3-5-sonnet',
      monthlyRequests: 25000,
      avgInputTokens: 1200,
      avgOutputTokens: 600,
      useCase: 'rag',
      qualityRequirement: 'balanced',
    });
    const top = result.topRecommendations[0].breakdown;
    expect(top.annualSavings).toBeCloseTo(top.monthlySavings * 12, 1);
  });

  it('10. covers all 6 required LLM providers in pricing catalog', () => {
    const providers = new Set(LLM_MODELS.map((m) => m.provider));
    expect(providers.size).toBe(6);
    expect(geminiFlash.provider).toBe('Google');
  });
});