# Customer Conversations

To validate real-world pain points around LLM API spend and model selection, I conducted 1-on-1 conversations via LinkedIn DMs with three AI builders and developers actively working with LLM APIs.

---

## Conversation 1: Dhanush Surada
- **Role / Focus:** AI Systems & Agentic Workflow Builder
- **Date & Channel:** Dec 16, 2026 — LinkedIn DM
- **Current Stack & Usage:** Uses OpenAI-compatible APIs alongside local open-weight models for multi-step agentic workflows.
- **Key Takeaways & Pain Points:**
  1. **Per-Task Cost Visibility:** In multi-step agentic pipelines, it is hard to see which individual step or sub-task is burning the most tokens.
  2. **API vs. Local Trade-offs:** Relies heavily on local inference during experimentation and lightweight tasks to avoid surprise API bills, reserving paid frontier APIs only for complex steps.
- **How This Influenced the Product:** Added **Smart Query Routing** (routing 70% of routine requests to fast/low-cost models while keeping 30% on frontier models) and included open-weight hosted models (Llama 3.3 70B, Qwen 2.5 72B) in the comparison engine.

---

## Conversation 2: Tooba Basheer
- **Role / Focus:** AI Developer & GenAI Builder
- **Date & Channel:** Dec 16, 2026 — LinkedIn DM
- **Current Stack & Usage:** Uses Groq and OpenAI-compatible APIs for fast-inference chat and GenAI applications.
- **Key Takeaways & Pain Points:**
  1. **Cost vs. Quality vs. Latency Triangle:** Switching to cheaper models isn't always straightforward—developers need to balance latency and output quality alongside token price.
  2. **Per-Request Granularity:** Wants clear visibility into how input vs. output token lengths impact monthly bills.
- **How This Influenced the Product:** Introduced explicit **Quality Requirement Tiers** (`Frontier`, `Balanced`, `Fast`) so recommendations never downgrade below the user's acceptable quality threshold, and separated input/output token pricing in the calculator.

---

## Conversation 3: HarryrajSinh Parmar
- **Role / Focus:** Full Stack Developer (AI Assistants & Web Apps)
- **Date & Channel:** Dec 16, 2026 — LinkedIn DM
- **Current Stack & Usage:** Builds AI assistants for startup founders using OpenAI and Gemini APIs.
- **Key Takeaways & Pain Points:**
  1. **Repeated Prompt Overhead:** System prompts and instructions get sent repeatedly with every user message, inflating input token bills.
  2. **Feature-Level Attribution:** Wants to identify which specific feature or workflow consumes the majority of tokens and leverage caching/batching discounts.
- **How This Influenced the Product:** Built interactive **Prompt Caching (`0%–90%` cacheable ratio slider)** and **24h Batch API discount toggles** directly into the primary workload configurator.
-