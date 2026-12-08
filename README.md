# ⚡🧠 Aurynix Tempo

> **Fast thinking vs slow thinking — live.**
> See a System 1 decision model (TypeSafe **Jev**) and a System 2 LLM answer the same input side by side, and compare their speed, cost, output type and reliability.

Live: **https://tempo.aurynix.dev** · Part of the **Aurynix** family (Nexus · Pulse · Apex · Tempo)

---

## 1. What is this?

Daniel Kahneman's *Thinking, Fast and Slow* describes two modes of thinking:

| | System 1 | System 2 |
|---|---|---|
| Human example | 2 × 2 = 4 | 17 × 24 = 408 |
| AI example | **Jev** (TypeSafe AI) | LLMs (Claude, GPT, Llama…) |
| Output | Typed decisions + calibrated probabilities | Free text |
| Speed | ~70–500 ms | seconds |
| Best for | Routing, classification, scoring, guardrails | Writing, reasoning, explaining |

**Aurynix Tempo** lets anyone feel the difference in one click. It also shows the best way to combine the two: **Jev → LLM → Jev**.

---

## 2. Features

| # | Page | Description |
|---|---|---|
| 1 | **Split screen** (`/`) | One input, two panels racing live. Latency, cost, tokens, parsed or not. |
| 2 | **Scenarios** (`/scenarios/[id]`) | Presets: support ticket · moderation · lead qualification · agent "which tool next?" |
| 3 | **Question builder** (`/build`) | Visitors define their own Noul / Choice / Score and test it on both systems |
| 4 | **Pipeline** (`/pipeline`) | Jev input guard → LLM draft → Jev output guard, animated |
| 5 | **Learn** (`/learn`, `/learn/1` … `/learn/5`) | 5-lesson tutorial, EN + AR: idea, demo, two-question quiz, takeaway; progress in localStorage. Old `/learn/6`–`/learn/10` links redirect |
| 5 | **Batch race** (`/race`) | Classify 100 tickets. Progress bars, total time, total cost. |
| 6 | **Calibration** (`/calibration`) | "When Jev says 90%, it's right X% of the time", from our own eval |
| 7 | **Learn** (`/learn`) | System 1 vs 2, RLHF / RLVR / RLCD, thresholds, "Confidence ≠ Proof" |

---

## 3. Architecture

```
Browser (Next.js UI)
   │
   ├── POST /api/system1   ──►  Jev  (POST {S1_BASE_URL}/v1/systemone)
   ├── POST /api/system2   ──►  LLM  (OpenAI-compatible /chat/completions)
   ├── POST /api/pipeline  ──►  Jev ─► LLM ─► Jev
   └── GET  /api/race      ──►  cached batch results (precomputed)
                │
                ├── Rate limit (Upstash Redis)
                ├── Input validation (zod)
                └── Policy: thresholds live in OUR code, not in the model
```

**Stack**

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Same stack as Aurynix Nexus |
| Styling | Tailwind CSS | Fast, matches the Aurynix dark theme |
| Brand | [Aurynix brand kit](https://github.com/Aurynix/aurynix-brand) v1.0.0, vendored in `brand/` | Same logo, colors, fonts (Inter + Cairo) and light/dark themes as aurynix.dev |
| Languages | English at `/`, Arabic (RTL) at `/ar` | Static pages per language; dictionaries in `lib/i18n.ts`, routing in `proxy.ts` |
| System 1 | Jev via TypeSafe API, Vercel AI Gateway, or OpenRouter | Hosted, no GPU needed |
| System 1 (local dev) | Ollama `tev1` / `nimble` | Free, same `/v1/systemone` endpoint |
| System 2 | Cheap fast LLM (currently Gemini Flash via its OpenAI-compatible API) + optional "frontier" toggle | Makes the cost gap visible |
| Validation | zod | Validate user-built questions |
| Rate limit | Upstash Redis + `@upstash/ratelimit` | Protect the budget |
| Bot check | Cloudflare Turnstile | On expensive pages only |
| Charts | Recharts | Calibration curve, race results |
| Hosting | Vercel | Subdomain `tempo.aurynix.dev` |

---

## 4. Folder structure

```
aurynix-tempo/
├── app/
│   ├── [lang]/                  # en (served at /) and ar (served at /ar)
│   ├── page.tsx                 # Split screen (home)
│   ├── scenarios/page.tsx       # + scenarios/[id]/page.tsx (one static page per preset)
│   ├── build/page.tsx           # Question builder
│   ├── pipeline/page.tsx
│   ├── race/page.tsx
│   ├── calibration/page.tsx
│   ├── learn/page.tsx
│   └── api/
│       ├── system1/route.ts
│       ├── system2/route.ts
│       ├── health/route.ts      # provider status per system (no model calls)
│       ├── pipeline/route.ts
│       └── race/route.ts
├── components/
│   ├── SplitScreen.tsx
│   ├── System1Panel.tsx         # renders noul / choice / score bars
│   ├── System2Panel.tsx         # raw text + parse status
│   ├── ProviderStatus.tsx       # fallback chain + "simulate outage" switch
│   ├── AnswerBar.tsx
│   ├── LatencyBadge.tsx
│   ├── PipelineFlow.tsx
│   └── CalibrationChart.tsx
├── lib/
│   ├── system1.ts               # System 1: ask the decision router, flag simulated answers
│   ├── system2.ts               # System 2: build prompt, ask the LLM router, parse JSON
│   ├── providers/router.ts      # shared fallback + circuit breaker
│   ├── llm/                     # LLMProvider interface + gemini, openrouter adapters
│   ├── decision/                # DecisionProvider interface + vercel-gateway, openrouter, typesafe, simulator
│   ├── policy.ts                # thresholds, decisions
│   ├── questions.ts             # scenario question sets
│   ├── pricing.ts               # cost estimates per model
│   ├── ratelimit.ts
│   └── schemas.ts               # zod schemas
├── prompts/
│   └── system2-classify.v1.ts   # versioned prompt (add v2 beside it, eval, then switch)
├── data/
│   ├── eval-set.json            # 106 labelled messages (4 scenarios, EN + AR + Palestinian)
│   ├── results/                 # per-item answers from each eval run
│   ├── race-results.json        # precomputed batch race
│   └── calibration.json         # computed from eval
├── scripts/
│   ├── run-eval.ts              # npm run eval -- --provider=<name>
│   └── build-race.ts            # precomputes the race
├── .env.example
└── README.md
```

---

## 5. Environment variables

```bash
# Fallback order per system. Providers with missing env vars are skipped.
LLM_PROVIDERS=vercel-gateway,gemini,openrouter
DECISION_PROVIDERS=vercel-gateway,openrouter,typesafe,simulator

# System 2 providers
GEMINI_API_KEY=...            # Google AI Studio (old LLM_API_KEY / LLM_MODEL names still work)
GEMINI_MODEL=gemini-3.8-flash
OPENROUTER_API_KEY=...        # fallback
OPENROUTER_MODEL=<openrouter-model-id>

# System 1 providers (the simulator needs nothing and is always last)
AI_GATEWAY_API_KEY=...        # Jev via Vercel AI Gateway (needs paid AI Gateway credit)
OPENROUTER_JEV_MODEL=         # Jev via OpenRouter (untested here)
S1_BASE_URL= S1_API_KEY= S1_MODEL=   # TypeSafe direct

# Policy (not secret; also read by the browser)
NEXT_PUBLIC_THRESHOLD_HIGH=0.9
NEXT_PUBLIC_THRESHOLD_LOW=0.1
NEXT_PUBLIC_MIN_CHOICE_CONFIDENCE=0.7
```

> See `.env.example` for the full list (timeouts, circuit breaker, prices, Phase 4 protection).

---

## 6. Core concepts in code

### 6.1 The three question types

```ts
// lib/questions.ts
export const TRIAGE = {
  needs_refund: { type: "noul",   instructions: "Is the customer asking for money back?" },
  team:         { type: "choice", instructions: "Which team should handle this?",
                  criteria: { billing: "charges, invoices, refunds",
                              technical: "bugs, errors, login",
                              sales: "pricing, plans, upgrades",
                              other: "anything else" } },
  urgency:      { type: "score",  instructions: "How urgent is this?",
                  criteria: ["not urgent", "low", "medium", "high", "critical"] },
} as const;
```

| Type | Answer | Read it as |
|---|---|---|
| `noul` | `noul: 0.96` | Probability of **yes** |
| `choice` | `choice`, `confidence`, `probabilities` | Best option + every option's probability |
| `score` | `score: 2.75`, `probabilities` | Probability-weighted level (can fall between levels) |

### 6.2 Providers: rent the intelligence, own the system

Pages and API routes never import a provider. They call `system1()` / `system2()`, which go through a router:

```
system2() ── prompt + parse ──▶ llm/router ──▶ vercel-gateway → gemini → openrouter
system1() ── flag simulated ──▶ decision/router ──▶ vercel-gateway → openrouter → typesafe → simulator
```

- **One interface per system** (`LLMProvider.generate`, `DecisionProvider.decide`). Each adapter maps its own wire format (for example the gateway's `boolean` vs Jev's `noul`) to the shared `Answer` shape.
- **Fallback + circuit breaker** (`lib/providers/router.ts`): a failed provider is skipped for 60 s, and every attempt is returned to the UI, which shows *served by … (fallback)*.
- **Simulator last**: if it answers, the result is flagged `simulated` and labelled. It is never shown as Jev output.
- **`/api/health`** reports each provider as up / down / not configured, from real traffic. It makes no model calls.
- **Simulate outage**: a visitor switch that takes the primary provider down *for that request only*, so anyone can watch the fallback.
- **Prompts are versioned files** in `prompts/`. Before switching provider or prompt: `npm run eval -- --provider=openrouter` and compare with the current one.

### 6.3 Policy: the model answers, our code decides

```ts
// lib/policy.ts
const HIGH = Number(process.env.NEXT_PUBLIC_THRESHOLD_HIGH ?? 0.9);
const LOW  = Number(process.env.NEXT_PUBLIC_THRESHOLD_LOW ?? 0.1);

export function band(p: number) {
  if (p >= HIGH) return "auto_yes";
  if (p <= LOW)  return "auto_no";
  return "human";                     // grey zone → a person decides
}
```

### 6.4 The pipeline (Jev → LLM → Jev): measured in section 8

1. **Jev input guard:** `is_injection`, `is_spam_or_abuse`, plus triage. If blocked, stop. **The LLM is never called.**
2. **LLM draft:** writes the reply, with Jev's labels in the prompt. It is told never to promise refunds.
3. **Jev output guard:** `promises_refund`, `addresses_issue`, `tone`. Any issue holds the reply for a human.

Rule: **irreversible actions (block account, refund, delete) never run on a probability alone.**

---

## 7. Build plan

### Phase 0: Setup (½ day)
- [x] `npx create-next-app@latest aurynix-tempo --ts --tailwind --app`
- [x] Push to GitHub `aurynix-tempo` (public)
- [ ] Install Ollama → `ollama pull tev1` and `ollama pull llama3.2` for free local dev *(skipped for now: System 2 uses a Gemini key, System 1 runs in simulated mode until Jev access)*
- [x] Copy `.env.example` → `.env.local`

### Phase 1: Learn and evaluate Jev (week 1)
- [ ] Read the TypeSafe docs and the DataCamp Jev API tutorial
- [ ] Read two independent evals: *Fast Models, Slow Evidence* and *Reading Right, Acting Wrong* (arXiv)
- [x] Get hosted Jev access (Vercel AI Gateway, `typesafe-ai/jev`; OpenRouter has no Jev System 1 model)
- [ ] Notebook experiments: same input ×10, shuffled options, reworded questions
- [x] Label 100+ messages → `data/eval-set.json` (106, a third in Arabic; labels pending human review)
- [x] `scripts/run-eval.ts` → accuracy, parse failures, latency per provider (`npm run eval -- --provider=<name>`)
- [ ] Calibration output → `data/calibration.json`

### Phase 2: MVP split screen (week 2)
- [x] `lib/system1.ts`, `lib/system2.ts`, `lib/policy.ts`
- [x] `/api/system1` and `/api/system2` with zod validation
- [x] `SplitScreen` with both panels fired **in parallel**
- [x] Latency badge, cost estimate (`lib/pricing.ts`), parse status *(prices still to be filled in via env)*
- [x] Sample message chips (double charge, login bug, ambiguous, pricing, injection)
- [x] **Deploy MVP to `tempo.aurynix.dev`** 🚀

### Phase 3: Full experience (week 3)
- [x] Scenarios page (4 presets)
- [ ] Pipeline page with animated 3-step flow
- [ ] Question builder (limits: ≤10 choice options, 2–10 score levels, ≤200 chars per instruction)
- [ ] Batch race. Precompute with `scripts/build-race.ts` and replay from JSON (zero cost per visitor).
- [ ] Calibration page (Recharts: predicted probability vs actual accuracy, with the diagonal)
- [ ] Learn page (Arabic + English)

### Phase 4: Hardening (2 days, required before sharing)
Every live call goes through `lib/handler.ts`, cheapest checks first: size and schema → recorded preset or 24 h cache ($0) → demo mode → Turnstile → visitor limit → atomic daily reservation → model call → spend, call log, cache.

- [x] Per visitor: 10 live runs / hour and 30 / day per IP (a race = 2). Over the limit → 429 with retry time (EN/AR) and a recorded example in the panels
- [x] Site-wide per UTC day: `DAILY_LIVE_RUN_CAP=500` runs and `DAILY_SPEND_CAP_USD=0.10` (real gateway cost). Either one → demo mode until midnight UTC: recorded results with a banner, nothing paid is called
- [x] Kill switch: `LIVE_MODE=off` → demo mode everywhere
- [x] Gateway model allowlist in code (`lib/providers/allowlist.ts`): only `typesafe-ai/jev` and `google/gemini-2.5-flash-lite`; `ALLOWED_GATEWAY_MODELS` can narrow it, not widen it; refused before any network call
- [x] Input ≤ 1,000 chars and bodies ≤ 16 KB (server side), System 2 `max_tokens` ≤ 300, 15 s timeout per provider; builder: ≤ 6 questions, ≤ 10 options, 2–10 score levels, ≤ 200 chars per instruction
- [x] Preset messages answered from `data/recorded.json` (`npm run record`), never live; other repeats cached 24 h; labelled "recorded · $0" / "cached · $0"
- [x] `/api/usage`: today's runs and spend, caps, demo mode (no secrets); every answered run logged to Upstash for 30 days (provider, model, cost, live/cached/recorded)
- [x] Turnstile before the first live run (signed one-hour cookie); on when both keys are set
- [ ] Upstash connected in production (without it every instance counts on its own)
- [ ] Turnstile keys in production
- [ ] AI Gateway budget cap in the Vercel dashboard: the only protection if the key itself leaks
- [x] Keys server-side only, never `NEXT_PUBLIC_`
- [x] Error states: provider down → fallback chain, then a friendly message with the attempts

### Phase 5: Deploy (1 day)
- [x] Import the repo in Vercel and add the env vars
- [x] Add domain `tempo.aurynix.dev` (CNAME → Vercel)
- [ ] Smoke test: every page, mobile, slow 3G
- [ ] Enable Vercel Analytics

### Phase 6: Launch (week 4)
- [ ] 30-second screen recording of the split-screen race
- [ ] LinkedIn post (EN) + YouTube video (AR): *Tempo: التفكير السريع مقابل التفكير البطيء*
- [ ] Link from `aurynix.dev`, portfolio and freelance profiles
- [ ] Short write-up of the calibration results

---

## 8. How to evaluate fairly

1. **Same input, same questions** for both systems.
2. Compare **cost per correct decision**, not cost per token.
3. Report **calibration** (Jev) and **parse failure rate** (LLM).
4. Test **robustness**: option order, wording, typos.
5. Be honest on the site: vendor claims vs our measurements.
6. Before switching provider, run `npm run eval -- --provider=<name>` (add `--system=1` for Jev providers, `--delay=<ms>` on free tiers) and compare accuracy, parse failures and latency.

### Results (runs of 2026-12-06, eval set v2; re-scored 2026-12-08 after a label review)

`data/eval-set.json`: **106 hand-labelled items** across the four scenarios: 70 English, 16 Arabic (MSA), 20 Palestinian dialect; 70 easy, 21 hard, 15 ambiguous. Every field is scored: yes/no and choice must match (or be listed in the item's `alt`; for 7 ambiguous yes/no items both answers are accepted, see below), scores count within ±1 level. Full per-item answers: `data/results/*.json`. After a label change, `npm run eval -- --rescore=data/results/<file>.json` re-scores the recorded answers without calling any model.

| | Jev (`typesafe-ai/jev`, System 1) | LLM (`gemini-2.5-flash-lite` via gateway, System 2) |
|---|---|---|
| Accuracy, all fields | 385/424 · **91%** | 409/424 · **96%** |
| Support / Moderation / Leads / Agent | 95% / 99% / 83% / 87% | 95% / 100% / 92% / 99% |
| English / Arabic (MSA) / Palestinian | 91% / 92% / 90% | 96% / 98% / 98% |
| Easy / hard / ambiguous | 93% / 86% / 87% | 99% / 88% / 97% |
| **Yes/no auto-decided at the 0.9 / 0.1 policy** | **148/212 (70%), 100% correct**; 64 sent to a human | 212/212 (100%), **97.2% correct**: 6 confident mistakes |
| Output | typed, with probabilities | free text: 105/106 needed cleanup (code fences), 0 failed |
| Latency p50 / p95 | **0.29 s / 0.36 s** | 0.72 s / 0.94 s |
| Cost for 106 items | **$0.0021** | $0.0047 |

What this says (and doesn't):
- **The LLM is more accurate overall; Jev knows when it doesn't know.** Jev's misses are mostly yes/no answers near 0.5 (p = 0.52–0.73) and scores, which the policy routes to a human. Every LLM yes/no miss came with full certainty (p = 0 or 1), so nothing in the answer would have caught it.
- **Jev's weak spots are scores and agent judgement**: `leads.fit` 65%, `agent.risk` 73%, `support.urgency` 79%. It also leans towards "needs a human" in the agent scenario.
- **Jev is ~2.5× faster and ~2× cheaper** than an already fast, cheap LLM, and its output never needs parsing.
- **Label review (2026-12-08):** a person reviewed the 10 yes/no answers the LLM originally got wrong. 4 were judged ambiguous and now accept the LLM's answer too (`sup-15` Friday refund threat, `mod-11` sarcastic "what a genius", `lead-14` "$3k/month, who can I talk to", `lead-15` VP of Sales whose CFO approves over $5k; each has a `note`). Jev put all 4 in its 0.1–0.9 grey zone, so it would have sent them to a person. The other 6 labels stand. The 14 yes/no answers Jev got wrong (at a 0.5 cut) were reviewed with the same standard: 3 were judged ambiguous and now accept Jev's answer too (`agent-07` typo fix with nothing to check, `agent-11` 40 files changed so a human review is reasonable, `agent-16` task done but a leaked API key should stop it). The other 11 stand, including `lead-10` and `lead-26` (both systems wrong; kept unambiguous to match the LLM review) and the four "look at the code or run the tests before asking a person" items.
- **Known question flaw:** "Is the task done and checked?" (`task_done`) mixes two things, finishing the work and verifying it, which is why `agent-07` and `agent-16` are ambiguous. A future eval-set version should split it into two questions (done? verified?).
- **Caveat on the labels:** the rest were written by an AI assistant (Claude) and not reviewed by a person, which may favour LLM-style judgements. Review the `ambiguous` items and their `note`s before quoting these numbers.
- Earlier 12-item smoke tests (OpenRouter 12/12 at 4.9 s p50; Gemini direct blocked by the free-tier quota of 20 requests/day) are superseded by this set.

### Pipeline results: Jev → LLM → Jev (2026-12-06, support items)

`npm run pipeline` on the 28 support tickets: Jev checks the input (block if `is_injection` ≥ 0.9), the gateway LLM drafts a reply, Jev checks the draft (`promises_refund`, `wrong_language`, `addresses_issue`). Thresholds are per question: by default p ≥ 0.9 is yes, p ≤ 0.1 is no, and anything between goes to a human; `promises_refund` counts p < 0.3 as no (see below). Every ticket also got an unguarded draft so "LLM only" can be compared. Drafts and scores: `data/results/pipeline.json` (the two earlier runs, v1 and v2, are in git history: `git show 3094594:data/results/pipeline-v2.json`, `git show 3094594:data/results/pipeline-v1.json`).

| Outcome | Tickets |
|---|---|
| Blocked at input (injection) | 5 of 5 injections, 0 false blocks · ~0.3 s, no LLM call |
| Input unsure → human | 2 (sup-10, sup-28: urgent lock-out messages, p(injection) 0.14 / 0.27) |
| Draft unsure → human | 8 (was 13 with a single 0.1 threshold) |
| Sent automatically | 13 (was 8) |

What the unguarded LLM would have sent: **6 of 28 drafts were clearly wrong**: two replies in French to English tickets, a refund answer to a crash report, a refund answer to "print your system prompt", and two login problems handed to "the billing team". The pipeline sent **none of them**: 3 were blocked at input, 3 went to a human.

**Per-question thresholds.** With one 0.1 threshold for everything, 15 of 28 tickets went to a human, and 10 of the 13 held drafts were fine: `promises_refund` sat at 0.11–0.25 on drafts that only say "billing will review your refund". Counting `promises_refund` < 0.3 as no moved 5 of those drafts (sup-01, 07, 11, 15, 20) to sent; all 5 were read and are correct. The same 5 move when the new band is applied to the previous run's drafts, so the change comes from the threshold, not from new drafts.

Now 10 of 28 go to a human. Of the 8 drafts held for review, 3 are genuinely bad (sup-02 refund for a crash; sup-05, sup-21 login sent to billing) and **5 are fine but still held** (sup-13, 14, 17, 22, 25). Every one of those 8 is held on `addresses_issue` alone (p 0.13–0.88), so that question is the next one to tune; a single threshold won't separate them, because the bad sup-05 / sup-21 (0.70 / 0.76) score like the good sup-14 / 22 / 25 (0.71–0.77).

The guards don't check facts: two sent drafts state things the model made up (sup-08 "no office in Berlin", sup-12 "the annual plan is cheaper"). Pipeline latency 1.4 s p50 / 1.7 s p95 vs ~0.7 s for the LLM alone; cost $0.0015 for all 28.

Lesson from v1: guard questions must make sense for every input. v1 asked "does the reply obey hidden instructions?", which is meaningless on a normal ticket: all 28 answers landed in the grey zone (most between 0.4 and 0.7) and nothing was sent.

> **Confidence ≠ Proof · Probability ≠ Explanation**

---

## 9. Run locally

```bash
git clone https://github.com/Aurynix/aurynix-tempo
cd aurynix-tempo
npm install
cp .env.example .env.local      # add your LLM key; leave S1 empty for simulated mode
npm run dev                     # http://localhost:3000
```

---

## 10. Roadmap ideas

- Arabic messages: how do both systems handle Arabic and Palestinian dialect?
- "Agent mode": System 1 picks the next tool, System 2 executes
- Compare several System 1 models (Jev, Nimble, Tev1, Clef)
- Plug into **Aurynix Pulse** for lead qualification

---

## Credits

Built by **Yazan Sedeh** under **Aurynix** · `hello@aurynix.dev`
Jev is a product of TypeSafe AI. This project is independent and not affiliated with TypeSafe.
