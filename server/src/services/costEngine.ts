import { LLM_MODELS, LLMModel, QualityTier, UseCase } from '../data/models';

export interface WorkloadInput {
  currentModelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  useCase: UseCase;
  qualityRequirement: QualityTier; // 'frontier' | 'balanced' | 'fast'
  cacheablePromptRatio?: number;   // 0 to 1 (e.g., 0.6 means 60% of input is repeated system prompt)
  isBatchEligible?: boolean;       // true if async/non-real-time workload
}

export interface OptimizationBreakdown {
  baseMonthlyCost: number;
  afterModelSwitchCost: number;
  afterCachingCost: number;
  afterBatchingCost: number;
  afterRoutingCost: number;
  finalMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
}

export interface RecommendationOption {
  label: string;
  model: LLMModel;
  breakdown: OptimizationBreakdown;
  appliedStrategies: string[];
}

export interface CostAnalysisResult {
  currentModel: LLMModel;
  currentMonthlyCost: number;
  currentAnnualCost: number;
  topRecommendations: RecommendationOption[];
}

const TIER_RANK: Record<QualityTier, number> = {
  fast: 1,
  balanced: 2,
  frontier: 3,
};

export function calculateRawMonthlyCost(
  model: LLMModel,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  if (monthlyRequests <= 0) return 0;
  const totalInputTokens = monthlyRequests * Math.max(0, avgInputTokens);
  const totalOutputTokens = monthlyRequests * Math.max(0, avgOutputTokens);

  const inputCost = (totalInputTokens / 1_000_000) * model.inputPricePer1M;
  const outputCost = (totalOutputTokens / 1_000_000) * model.outputPricePer1M;

  return Number((inputCost + outputCost).toFixed(4));
}

export function evaluateModelWithStrategies(
  targetModel: LLMModel,
  currentMonthlyCost: number,
  input: WorkloadInput
): { breakdown: OptimizationBreakdown; strategies: string[] } {
  const strategies: string[] = [];
  const { monthlyRequests, avgInputTokens, avgOutputTokens } = input;

  if (monthlyRequests <= 0 || currentMonthlyCost <= 0) {
    return {
      breakdown: {
        baseMonthlyCost: 0,
        afterModelSwitchCost: 0,
        afterCachingCost: 0,
        afterBatchingCost: 0,
        afterRoutingCost: 0,
        finalMonthlyCost: 0,
        monthlySavings: 0,
        annualSavings: 0,
        savingsPercentage: 0,
      },
      strategies: [],
    };
  }

  // 1. Model Switch Cost
  const afterModelSwitchCost = calculateRawMonthlyCost(
    targetModel,
    monthlyRequests,
    avgInputTokens,
    avgOutputTokens
  );

  if (targetModel.id !== input.currentModelId && afterModelSwitchCost < currentMonthlyCost) {
    strategies.push(`Switch to ${targetModel.name}`);
  }

  // 2. Prompt Caching Savings (applies to cacheable portion of input tokens)
  const cacheRatio = Math.min(1, Math.max(0, input.cacheablePromptRatio ?? 0.5));
  let afterCachingCost = afterModelSwitchCost;
  if (targetModel.cachedInputDiscount > 0 && cacheRatio > 0 && avgInputTokens > 0) {
    const rawInputCost = ((monthlyRequests * avgInputTokens) / 1_000_000) * targetModel.inputPricePer1M;
    const cachingSavings = rawInputCost * cacheRatio * targetModel.cachedInputDiscount;
    afterCachingCost = Math.max(0, afterModelSwitchCost - cachingSavings);
    if (cachingSavings > 0.01) {
      strategies.push(`Prompt Caching (${Math.round(targetModel.cachedInputDiscount * 100)}% off cached input)`);
    }
  }

  // 3. Batch API Pricing Savings
  let afterBatchingCost = afterCachingCost;
  if (input.isBatchEligible && targetModel.batchDiscount > 0) {
    afterBatchingCost = afterCachingCost * (1 - targetModel.batchDiscount);
    strategies.push(`Batch API (${Math.round(targetModel.batchDiscount * 100)}% async discount)`);
  }

  // 4. Smart Model Routing (route 70% simple queries to fast tier if using balanced/frontier)
  let afterRoutingCost = afterBatchingCost;
  if (TIER_RANK[targetModel.tier] >= 2 && (input.useCase === 'chat' || input.useCase === 'rag')) {
    const fastModel = LLM_MODELS.find((m) => m.id === 'gemini-2.0-flash') || LLM_MODELS[0];
    const fastCost = calculateRawMonthlyCost(fastModel, monthlyRequests, avgInputTokens, avgOutputTokens);
    if (fastCost < afterBatchingCost) {
      // 70% routed to fast model, 30% kept on target model
      afterRoutingCost = afterBatchingCost * 0.3 + fastCost * 0.7;
      strategies.push('Smart Query Routing (70% simple -> fast model)');
    }
  }

  const finalMonthlyCost = Number(afterRoutingCost.toFixed(2));
  const baseRounded = Number(currentMonthlyCost.toFixed(2));
  const monthlySavings = Number(Math.max(0, baseRounded - finalMonthlyCost).toFixed(2));
  const annualSavings = Number((monthlySavings * 12).toFixed(2));
  const savingsPercentage =
    baseRounded > 0 ? Number(((monthlySavings / baseRounded) * 100).toFixed(1)) : 0;

  return {
    breakdown: {
      baseMonthlyCost: baseRounded,
      afterModelSwitchCost: Number(afterModelSwitchCost.toFixed(2)),
      afterCachingCost: Number(afterCachingCost.toFixed(2)),
      afterBatchingCost: Number(afterBatchingCost.toFixed(2)),
      afterRoutingCost: finalMonthlyCost,
      finalMonthlyCost,
      monthlySavings,
      annualSavings,
      savingsPercentage,
    },
    strategies,
  };
}

export function analyzeWorkload(input: WorkloadInput): CostAnalysisResult {
  const currentModel =
    LLM_MODELS.find((m) => m.id === input.currentModelId) || LLM_MODELS[0];

  const currentMonthlyCost = calculateRawMonthlyCost(
    currentModel,
    input.monthlyRequests,
    input.avgInputTokens,
    input.avgOutputTokens
  );

  const minRequiredRank = TIER_RANK[input.qualityRequirement];

  // Filter models that meet quality threshold
  const eligibleModels = LLM_MODELS.filter(
    (m) => TIER_RANK[m.tier] >= minRequiredRank
  );

  const evaluated = eligibleModels.map((model) => {
    const { breakdown, strategies } = evaluateModelWithStrategies(
      model,
      currentMonthlyCost,
      input
    );
    return { model, breakdown, strategies };
  });

  // Sort by lowest final monthly cost
  evaluated.sort((a, b) => a.breakdown.finalMonthlyCost - b.breakdown.finalMonthlyCost);

  const topRecommendations: RecommendationOption[] = [];

  // Option 1: Maximum Savings (Cheapest eligible)
  if (evaluated[0]) {
    topRecommendations.push({
      label: 'Maximum Savings',
      model: evaluated[0].model,
      breakdown: evaluated[0].breakdown,
      appliedStrategies: evaluated[0].strategies,
    });
  }

  // Option 2: Best Quality / Frontier Upgrade or Alternative
  const bestFrontier = evaluated.find(
    (e) => e.model.tier === 'frontier' && e.model.id !== evaluated[0]?.model.id
  );
  if (bestFrontier) {
    topRecommendations.push({
      label: 'Best Frontier Value',
      model: bestFrontier.model,
      breakdown: bestFrontier.breakdown,
      appliedStrategies: bestFrontier.strategies,
    });
  }

  // Option 3: Same Provider Optimization (No vendor migration needed)
  const sameProvider = evaluated.find(
    (e) =>
      e.model.provider === currentModel.provider &&
      !topRecommendations.some((r) => r.model.id === e.model.id)
  );
  if (sameProvider) {
    topRecommendations.push({
      label: `Stay on ${currentModel.provider}`,
      model: sameProvider.model,
      breakdown: sameProvider.breakdown,
      appliedStrategies: sameProvider.strategies,
    });
  }

  return {
    currentModel,
    currentMonthlyCost: Number(currentMonthlyCost.toFixed(2)),
    currentAnnualCost: Number((currentMonthlyCost * 12).toFixed(2)),
    topRecommendations: topRecommendations.slice(0, 3),
  };
}