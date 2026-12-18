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

const API_BASE = import.meta.env.VITE_API_URL || '';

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