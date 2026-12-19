import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Calculator,
  TrendingDown,
  Share2,
  Mail,
  CheckCircle2,
  ArrowRight,
  Layers,
  Zap,
  ShieldCheck,
} from 'lucide-react';

interface LLMModel {
  id: string;
  name: string;
  provider: string;
  tier: 'frontier' | 'balanced' | 'fast';
  inputPricePer1M: number;
  outputPricePer1M: number;
}

interface WorkloadInput {
  currentModelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  useCase: 'chat' | 'coding' | 'summarization' | 'classification' | 'rag' | 'reasoning';
  qualityRequirement: 'frontier' | 'balanced' | 'fast';
  cacheablePromptRatio: number;
  isBatchEligible: boolean;
}

interface RecommendationOption {
  label: string;
  model: LLMModel;
  breakdown: {
    baseMonthlyCost: number;
    finalMonthlyCost: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPercentage: number;
  };
  appliedStrategies: string[];
}

interface AnalysisResult {
  currentModel: LLMModel;
  currentMonthlyCost: number;
  currentAnnualCost: number;
  topRecommendations: RecommendationOption[];
}

const DEFAULT_WORKLOAD: WorkloadInput = {
  currentModelId: 'gpt-4o',
  monthlyRequests: 50000,
  avgInputTokens: 800,
  avgOutputTokens: 350,
  useCase: 'chat',
  qualityRequirement: 'balanced',
  cacheablePromptRatio: 0.5,
  isBatchEligible: false,
};

const API_BASE = import.meta.env.VITE_API_URL || 'https://meterline-api-x0qt.onrender.com';

export default function App() {
  const [models, setModels] = useState<LLMModel[]>([]);
  const [workload, setWorkload] = useState<WorkloadInput>(() => {
    const saved = localStorage.getItem('meterline_workload');
    return saved ? JSON.parse(saved) : DEFAULT_WORKLOAD;
  });

  const [plainText, setPlainText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseSource, setParseSource] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [reportSlug, setReportSlug] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [isSendingLead, setIsSendingLead] = useState(false);

  useEffect(() => {
    localStorage.setItem('meterline_workload', JSON.stringify(workload));
  }, [workload]);

  useEffect(() => {
    fetch(`${API_BASE}/api/models`)
      .then((res) => res.json())
      .then((data) => {
        if (data.models) setModels(data.models);
      })
      .catch(() => console.warn('Could not fetch models from server'));

    const pathMatch = window.location.pathname.match(/^\/r\/([a-zA-Z0-9_-]+)/);
    if (pathMatch) {
      const slug = pathMatch[1];
      fetch(`${API_BASE}/api/reports/${slug}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((report) => {
          if (report) {
            setWorkload(report.workload);
            setAnalysis(report.analysis);
            setReportSlug(report.slug);
          }
        })
        .catch(() => {});
    }
  }, []);

  const handlePlainEnglishParse = async () => {
    if (!plainText.trim()) return;
    setIsParsing(true);
    setParseSource(null);
    try {
      const res = await fetch(`${API_BASE}/api/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: plainText }),
      });
      const data = await res.json();
      if (data.workload) {
        setWorkload((prev) => ({ ...prev, ...data.workload }));
        setParseSource(data.source === 'gemini' ? 'Parsed with Gemini AI' : 'Parsed automatically');
      }
    } catch {
      alert('Server unreachable. Make sure backend is running.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCalculating(true);
    setLeadSubmitted(false);
    try {
      const res = await fetch(`${API_BASE}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (data.analysis) {
        setAnalysis(data.analysis);
        setReportSlug(data.slug);
        window.history.pushState({}, '', `/r/${data.slug}`);
      }
    } catch {
      alert('Could not calculate report. Check backend connection.');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleCopyShareLink = () => {
    const shareUrl = `${window.location.origin}/r/${reportSlug}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    setIsSendingLead(true);
    try {
      const res = await fetch(`${API_BASE}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company, reportSlug }),
      });
      if (res.ok) {
        setLeadSubmitted(true);
      }
    } finally {
      setIsSendingLead(false);
    }
  };

  const topRec = analysis?.topRecommendations?.[0];
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white">Meterline</span>
              <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/20">
                LLM Cost Optimizer
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-400 hidden sm:flex items-center gap-4">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> No Login Required
            </span>
            <span>6 Providers • 14 Models</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-10">
        <section className="text-center max-w-3xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Cut Your LLM API Bill by up to{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-400">
              85% Without Losing Quality
            </span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg">
            Compare live token pricing across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq/Together—with instant savings from Prompt Caching, Batching, and Smart Routing.
          </p>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <label htmlFor="plain-english-input" className="flex items-center gap-2 text-sm font-semibold text-sky-300">
              <Sparkles className="w-4 h-4" /> Describe your workload in plain English (AI Auto-Fill)
            </label>
            {parseSource && (
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                ✓ {parseSource}
              </span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="plain-english-input"
              type="text"
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              placeholder='e.g., "We use GPT-4o for 80k customer support chats a month with long system prompts"'
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="button"
              onClick={handlePlainEnglishParse}
              disabled={isParsing || !plainText.trim()}
              className="bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold px-5 py-3 rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {isParsing ? 'Parsing...' : 'Auto-Fill Form'}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400">
            <span>Try sample:</span>
            <button
              type="button"
              onClick={() => setPlainText('We run Claude 3.5 Sonnet for 40k coding assistant requests per month, high quality needed')}
              className="underline hover:text-sky-300 cursor-pointer"
            >
              Coding assistant (40k/mo)
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setPlainText('Nightly batch summarization of 120k documents using GPT-4o, fast quality is fine')}
              className="underline hover:text-sky-300 cursor-pointer"
            >
              Batch summarization (120k/mo)
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCalculate}
            className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 h-fit"
          >
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-sky-400" /> Workload Configuration
            </h2>

            <div>
              <label htmlFor="model-select" className="block text-xs font-medium text-slate-400 mb-1.5">
                Current LLM Model
              </label>
              <select
                id="model-select"
                value={workload.currentModelId}
                onChange={(e) => setWorkload({ ...workload, currentModelId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
              >
                {models.length > 0 ? (
                  models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.provider} — {m.name} (${m.inputPricePer1M}/${m.outputPricePer1M} per 1M)
                    </option>
                  ))
                ) : (
                  <option value="gpt-4o">OpenAI — GPT-4o ($2.50/$10.00 per 1M)</option>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="monthly-requests" className="block text-xs font-medium text-slate-400 mb-1.5">
                Monthly API Requests
              </label>
              <input
                id="monthly-requests"
                type="number"
                min={1}
                required
                value={workload.monthlyRequests}
                onChange={(e) => setWorkload({ ...workload, monthlyRequests: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="input-tokens" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Avg Input Tokens
                </label>
                <input
                  id="input-tokens"
                  type="number"
                  min={1}
                  required
                  value={workload.avgInputTokens}
                  onChange={(e) => setWorkload({ ...workload, avgInputTokens: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label htmlFor="output-tokens" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Avg Output Tokens
                </label>
                <input
                  id="output-tokens"
                  type="number"
                  min={1}
                  required
                  value={workload.avgOutputTokens}
                  onChange={(e) => setWorkload({ ...workload, avgOutputTokens: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="use-case" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Primary Use Case
                </label>
                <select
                  id="use-case"
                  value={workload.useCase}
                  onChange={(e) => setWorkload({ ...workload, useCase: e.target.value as WorkloadInput['useCase'] })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="chat">Customer Chat / Support</option>
                  <option value="coding">Coding / Code Gen</option>
                  <option value="rag">RAG / Doc Q&A</option>
                  <option value="summarization">Summarization</option>
                  <option value="classification">Classification / Tagging</option>
                  <option value="reasoning">Complex Reasoning</option>
                </select>
              </div>
              <div>
                <label htmlFor="quality-tier" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Quality Requirement
                </label>
                <select
                  id="quality-tier"
                  value={workload.qualityRequirement}
                  onChange={(e) =>
                    setWorkload({ ...workload, qualityRequirement: e.target.value as WorkloadInput['qualityRequirement'] })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="frontier">Frontier (Highest Accuracy)</option>
                  <option value="balanced">Balanced (Great Value)</option>
                  <option value="fast">Fast / Lightweight</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Repeated System Prompt (Cacheable %)</span>
                <span className="text-sky-300 font-semibold">{Math.round(workload.cacheablePromptRatio * 100)}%</span>
              </div>
              <input
                type="range"
                aria-label="Repeated System Prompt Cacheable Percentage"
                min={0}
                max={0.9}
                step={0.1}
                value={workload.cacheablePromptRatio}
                onChange={(e) => setWorkload({ ...workload, cacheablePromptRatio: parseFloat(e.target.value) })}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={workload.isBatchEligible}
                onChange={(e) => setWorkload({ ...workload, isBatchEligible: e.target.checked })}
                className="w-4 h-4 rounded accent-sky-500"
              />
              Workload can run asynchronously (Batch API eligible)
            </label>

            <button
              type="submit"
              disabled={isCalculating}
              className="w-full bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-400 hover:to-emerald-400 text-slate-950 font-bold py-3.5 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              {isCalculating ? 'Analyzing Spend...' : 'Calculate Savings'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="lg:col-span-7 space-y-6">
            {!analysis ? (
              <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-12 text-center space-y-3">
                <Layers className="w-10 h-10 text-slate-600 mx-auto" />
                <h3 className="text-lg font-semibold text-slate-300">Ready to Analyze Your Token Spend</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Enter your monthly requests and model on the left—or use the AI box above—to see your custom savings breakdown.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-6 shadow-xl">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Estimated Maximum Savings
                      </span>
                      <div className="mt-1 flex items-baseline gap-3">
                        <span className="text-4xl sm:text-5xl font-extrabold text-white">
                          ${topRec?.breakdown.monthlySavings.toLocaleString()}/mo
                        </span>
                        <span className="text-sm font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                          Save {topRec?.breakdown.savingsPercentage}%
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 mt-1">
                        ${topRec?.breakdown.annualSavings.toLocaleString()} saved annually • Current spend: $
                        {analysis.currentMonthlyCost.toLocaleString()}/mo ({analysis.currentModel.name})
                      </p>
                    </div>
                    {reportSlug && (
                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
                      >
                        {copiedLink ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Link Copied!
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4 text-sky-400" /> Share Report URL
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {topRec && (
                    <div className="mt-6 pt-5 border-t border-slate-800 space-y-3">
                      <div className="text-xs font-medium text-slate-400">Monthly Spend Comparison</div>
                      <div className="space-y-2.5">
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-300">Current ({analysis.currentModel.name})</span>
                            <span className="font-semibold text-rose-400">
                              ${analysis.currentMonthlyCost.toLocaleString()}/mo
                            </span>
                          </div>
                          <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-rose-500 rounded-full w-full" />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-300">Optimized ({topRec.model.name})</span>
                            <span className="font-semibold text-emerald-400">
                              ${topRec.breakdown.finalMonthlyCost.toLocaleString()}/mo
                            </span>
                          </div>
                          <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.max(4, Math.min(100, (topRec.breakdown.finalMonthlyCost / Math.max(1, analysis.currentMonthlyCost)) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                    Top Optimization Paths
                  </h3>
                  {analysis.topRecommendations.map((rec, idx) => (
                    <div
                      key={rec.model.id + idx}
                      className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            {rec.label}
                          </span>
                          <span className="text-xs text-slate-400">{rec.model.provider}</span>
                        </div>
                        <h4 className="text-lg font-bold text-white">{rec.model.name}</h4>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {rec.appliedStrategies.map((st, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 text-xs bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-full"
                            >
                              <Zap className="w-3 h-3 text-amber-400" /> {st}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <div className="text-2xl font-extrabold text-emerald-400">
                          ${rec.breakdown.finalMonthlyCost.toLocaleString()}
                          <span className="text-xs font-normal text-slate-400">/mo</span>
                        </div>
                        <div className="text-xs text-slate-400">
                          Save ${rec.breakdown.monthlySavings.toLocaleString()}/mo ({rec.breakdown.savingsPercentage}%)
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-6">
                  {leadSubmitted ? (
                    <div className="flex items-center gap-3 text-emerald-400">
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <div>
                        <h4 className="font-bold text-white">Report Saved & Sent!</h4>
                        <p className="text-xs text-slate-400">
                          We sent a permanent link to your report to <b>{email}</b>.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="space-y-3">
                      <div className="flex items-center gap-2 text-white font-bold text-base">
                        <Mail className="w-5 h-5 text-sky-400" /> Email & Save This Optimization Report
                      </div>
                      <p className="text-xs text-slate-400">
                        Send a copy of this cost breakdown and shareable link to your inbox for your team review.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@company.com"
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                        />
                        <input
                          type="text"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder="Company (optional)"
                          className="sm:w-44 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                        />
                        <button
                          type="submit"
                          disabled={isSendingLead}
                          className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-sm transition cursor-pointer"
                        >
                          {isSendingLead ? 'Sending...' : 'Send Report'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
