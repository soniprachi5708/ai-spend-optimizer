import express, { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { nanoid } from 'nanoid';
import { Resend } from 'resend';
import { LLM_MODELS } from '../data/models';
import { analyzeWorkload, WorkloadInput } from '../services/costEngine';
import { parsePlainEnglishWorkload } from '../services/aiParser';
import { ReportModel, LeadModel } from '../models/Schemas';

const router = express.Router();

// Rate limiter for AI endpoint (protects API spend)
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // max 15 AI parse calls per IP per 15 mins
  message: { error: 'Too many AI parse requests. Please wait 15 minutes or fill the form manually.' },
});

// 1. Get all supported models & pricing
router.get('/models', (_req: Request, res: Response) => {
  res.json({ models: LLM_MODELS });
});

// 2. Plain-English AI Intake
router.post('/parse', aiLimiter, async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || text.trim().length < 5) {
      return res.status(400).json({ error: 'Please enter a short description of your LLM workload.' });
    }
    const result = await parsePlainEnglishWorkload(text.slice(0, 600));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to parse workload description.' });
  }
});

// 3. Calculate savings & create a public shareable report
router.post('/reports', async (req: Request, res: Response) => {
  try {
    const workload: WorkloadInput = req.body;
    if (!workload || !workload.currentModelId || workload.monthlyRequests === undefined) {
      return res.status(400).json({ error: 'Invalid workload parameters.' });
    }

    const analysis = analyzeWorkload(workload);
    const slug = nanoid(8);

    // Save to MongoDB if connected, otherwise return ephemeral report
    try {
      await ReportModel.create({ slug, workload, analysis });
    } catch (dbErr) {
      console.warn('MongoDB write skipped (check connection):', dbErr);
    }

    res.status(201).json({ slug, workload, analysis });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate cost analysis report.' });
  }
});

// 4. Fetch a public shareable report by slug
router.get('/reports/:slug', async (req: Request, res: Response) => {
  try {
    const report = await ReportModel.findOne({ slug: req.params.slug });
    if (!report) {
      return res.status(404).json({ error: 'Report not found.' });
    }
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: 'Error retrieving report.' });
  }
});

// 5. Capture Lead & Send Email via Resend
router.post('/leads', async (req: Request, res: Response) => {
  try {
    const { email, company, reportSlug } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please provide a valid work email.' });
    }

    try {
      await LeadModel.create({ email, company, reportSlug: reportSlug || 'direct' });
    } catch (dbErr) {
      console.warn('MongoDB lead write skipped:', dbErr);
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const reportLink = `${frontendUrl}/r/${reportSlug || ''}`;

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && resendKey !== 'your_resend_api_key_here') {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from: 'Meterline Optimizer <onboarding@resend.dev>',
        to: email,
        subject: 'Your LLM Cost Optimization Report is Ready',
        html: `
          <h2>Your AI Spend Optimization Report</h2>
          <p>Thanks for using Meterline LLM Cost Optimizer${company ? ` for <b>${company}</b>` : ''}.</p>
          <p>View and share your full breakdown anytime here:</p>
          <p><a href="${reportLink}">${reportLink}</a></p>
        `,
      });
    }

    res.status(201).json({ success: true, reportLink });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save lead or send email.' });
  }
});

// 6. Dynamic Open Graph (OG) Social Preview Card (SVG)
router.get('/og/:slug', async (req: Request, res: Response) => {
  let savings = '$1,240/mo';
  let currentModel = 'GPT-4o';
  let recommendedModel = 'Gemini 2.0 Flash';

  try {
    const report = await ReportModel.findOne({ slug: req.params.slug });
    if (report && report.analysis) {
      const top = report.analysis.topRecommendations?.[0];
      currentModel = report.analysis.currentModel?.name || currentModel;
      if (top) {
        savings = `$${top.breakdown.monthlySavings.toLocaleString()}/mo (${top.breakdown.savingsPercentage}%)`;
        recommendedModel = top.model.name;
      }
    }
  } catch {
    // Use defaults if DB unavailable
  }

  const svg = `
  <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://w3.org">
    <rect width="1200" height="630" fill="#0f172a"/>
    <rect x="48" y="48" width="1104" height="534" rx="24" fill="#1e293b" stroke="#334155" stroke-width="2"/>
    <text x="96" y="130" fill="#38bdf8" font-family="Arial, sans-serif" font-size="28" font-weight="bold">METERLINE // LLM COST OPTIMIZER</text>
    <text x="96" y="230" fill="#f8fafc" font-family="Arial, sans-serif" font-size="44" font-weight="bold">Estimated AI Spend Savings:</text>
    <text x="96" y="340" fill="#4ade80" font-family="Arial, sans-serif" font-size="84" font-weight="bold">${savings}</text>
    <text x="96" y="440" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="30">Current: ${currentModel}  →  Recommended: ${recommendedModel}</text>
    <text x="96" y="520" fill="#94a3b8" font-family="Arial, sans-serif" font-size="24">Analyze your own token spend for free at Meterline</text>
  </svg>`;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(svg);
});

export default router;