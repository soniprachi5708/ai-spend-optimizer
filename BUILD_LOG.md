# Build Log

## Day 1 - Dec 15, 2026
- Decided the architecture: **MERN Stack with TypeScript** (`client` with React + Vite + TS, `server` with Node.js + Express + TS, and MongoDB for persistence).
- Initialized the monorepo structure and created all required root documentation files (`ARCHITECTURE.md`, `GTM.md`, `UNIT_ECONOMICS.md`, etc.).
- Next steps: Populate live token pricing data for all 6 LLM providers and build the core cost optimization engine.

-## Day 2 - Dec 16, 2026
- Researched and documented official token pricing across all 6 LLM providers (`OpenAI`, `Anthropic`, `Google`, `Mistral`, `DeepSeek`, `Groq/Together`) in `PRICING_SOURCES.md` and `server/src/data/models.ts`.
- Built the deterministic Cost Optimization Engine (`server/src/services/costEngine.ts`) supporting model switching, prompt caching, batch pricing discounts, and smart query routing.
- Added 10 automated unit tests using Vitest (`server/src/tests/costEngine.test.ts`) covering edge cases, quality tiers, and savings calculations—all passing.
-## Day 3 - Dec 17, 2026
- Built MongoDB Mongoose schemas (`ReportModel` and `LeadModel`) in `server/src/models/Schemas.ts` for persisting shareable reports and captured email leads.
- Implemented the Plain-English AI Intake service (`server/src/services/aiParser.ts`) using Gemini 2.0 Flash with structured JSON output and a deterministic fallback parser.
- Added Express REST endpoints (`GET /api/models`, `POST /api/parse` with IP rate limiting, `POST/GET /api/reports`, `POST /api/leads` with Resend email integration, and `GET /api/og/:slug` for dynamic Open Graph preview cards).
-