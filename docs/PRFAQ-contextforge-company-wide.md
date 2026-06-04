# ContextForge — Company-Wide PRFAQ
**Version:** 1.0  
**Date:** 2026-06-04  
**Audience:** All functions — Engineering, Product, Design, Leadership  
**Classification:** Internal

---

## Press Release

### ContextForge: The AI Layer That Remembers Everything Your Team Has Ever Built, Decided, or Shipped

*From session continuity to autonomous coding to living documentation — ContextForge is the operating system every AI coding tool runs on.*

**BENGALURU, June 2026** — Today ContextForge launches the Universal Context Memory Protocol (UCMP), the first open standard for persistent AI session state. Starting from a simple premise — AI tools shouldn't start from scratch every session — ContextForge builds upward into an org-wide AI intelligence layer that makes every developer, PM, and tech lead dramatically more effective with the AI tools they already use.

Unlike point solutions that optimize a single AI tool, ContextForge operates beneath all of them. Engineers switch between Claude Code, Cursor, Copilot, Cline, and Continue without losing context. PMs prototype with an AI that knows what's already been built and why. Engineering Managers see every in-flight session across the team in a single dashboard. And as the knowledge graph accumulates, every AI interaction in the org gets smarter, faster, and cheaper — without any additional work from the people doing the work.

**The LSP play.** In 2016, Microsoft's Language Server Protocol transformed the editor ecosystem: instead of each language building a plugin for each editor (N×M integrations), one LSP server served all editors at once. UCMP does the same for AI tools. Instead of each AI assistant independently figuring out your codebase context from scratch, one open protocol — readable by any compliant tool — carries that context everywhere. ContextForge wrote the spec and ships the first implementation. As more tools adopt UCMP, every tool that integrates distributes ContextForge deeper into developer infrastructure.

**Built for engineering orgs at the context-crisis inflection point.** ContextForge is designed for Series B–D engineering organizations — 150 to 300 engineers — that have recently scaled headcount faster than their documentation and institutional knowledge can absorb. The champion is typically a VP of Engineering or Head of Developer Experience who is watching onboarding time balloon, seeing repeated architectural mistakes from engineers who don't know the context, and fielding complaints about AI tools that "don't understand our codebase." ContextForge gives them a single deployable that fixes all three.

---

## Capability at a Glance

| # | Capability | Primary Persona | Phase | Status |
|---|---|---|---|---|
| 1 | Cross-tool session continuity | Engineer | 1 | **Live** |
| 2 | Cross-device session continuity | Engineer | 1 | **Live** |
| 3 | Colleague session handoff | Engineer | 1 | **Live** |
| 4 | Persistent decision trail | Engineer / TL | 1 | **Live** |
| 5 | 5-tool adapter install | DevEx / TL | 1 | **Live** |
| 6 | Session timeline dashboard | EM | 1 | **Live** |
| 7 | API key auth & audit | DevEx / EM | 1 | **Live** |
| 8 | Org knowledge graph | TL / Architect | 2 | Roadmap |
| 9 | Semantic code context (4–12x efficiency) | Engineer | 2 | Roadmap |
| 10 | Per-engineer memory snapshots | Engineer | 2 | Roadmap |
| 11 | Cross-service impact analysis | TL / EM | 2 | Roadmap |
| 12 | AI cost governance & reporting | CTO / EM | 2 | Roadmap |
| 13 | Context-aware PM prototyping | PM | 2 | Roadmap |
| 14 | Autonomous code generation | TL / Engineer | 3 | Roadmap |
| 15 | Human confirmation gate | EM / TL | 3 | Roadmap |
| 16 | Org-compatible deploy | Engineer | 3 | Roadmap |
| 17 | Living documentation | PM / TL | 4 | Roadmap |
| 18 | PRD auto-annotation | PM | 4 | Roadmap |
| 19 | L1–L2–L3 sync closure | PM / TL | 4 | Roadmap |
| 20 | Onboarding acceleration | EM / HR | 1–2 | **Live → Phase 2** |
| 21 | Institutional memory preservation | CTO / EM | 1–2 | **Live → Phase 2** |

---

## By Persona

---

## Software Engineer

---

### 1. Cross-Tool Session Continuity `[LIVE]`

**What it does:** Pick up exactly where you left off in Cursor when you open Claude Code — same intent, same files touched, same decisions, same open questions. No re-prompting.

**How it works:** `contextforge init` injects a one-line instruction into each tool's rules file (`.cursorrules`, `CLAUDE.md`, `.clinerules`, etc.) telling it to read `.contextforge/session.md` at session start. That file is a plain Markdown document updated continuously by the daemon with your current intent, decisions, and context.

**How to use it:**
```bash
contextforge init          # run once per repo
# Then just switch tools — context transfers automatically
contextforge handoff       # optionally write an explicit summary before switching
```

---

### 2. Cross-Device Session Continuity `[LIVE]`

**What it does:** Start work on your Mac, commit, open the same repo on a Linux dev box or even an iPad with a remote editor — the AI picks up in the exact mental state you left.

**How it works:** `session.md` is a git-committed file. `git push` on Device A, `git pull` on Device B. The session state — intent, decisions, files touched, handoff summary — travels with the code. The incoming tool reads it identically to how it reads any other session.

**How to use it:**
```bash
# Device A
contextforge handoff "Finishing JWT middleware — next: write tests"
git add .contextforge/session.md && git commit -m "contextforge: handoff"
git push

# Device B — after git pull, just open the repo in any UCMP tool
```

---

### 3. Colleague Session Handoff `[LIVE]`

**What it does:** Take over a PR from a teammate — including what they were thinking, what they decided, and what's left — without a synchronous meeting or a long Slack thread.

**How it works:** When your colleague's tool writes `## Handoff Summary` and `## Next Intended Step` to `session.md`, those fields are committed to the branch. When you check out the branch and open any UCMP-compliant tool, the AI surfaces the summary immediately.

**Prerequisite:** Both engineers must have run `contextforge init` on the repo at least once. The repo must have a `.contextforge/` directory committed.

**How to use it:**
```bash
# Colleague (outgoing)
contextforge handoff "Stripe migration 80% done — refund webhook test still needed"
git push

# You (incoming)
git checkout feat/stripe-v3-migration
# Open Claude Code / Cursor / Cline — handoff summary appears automatically
```

---

### 4. Persistent Decision Trail `[LIVE]`

**What it does:** Every architectural decision made during an AI session is recorded with a timestamp and never lost — even if the engineer who made it leaves the team.

**How it works:** Decisions are appended to `## Decisions Made` in `session.md` (append-only by spec — no decision can be edited or deleted once written). The section is committed to git and travels with the codebase forever.

**How to use it:**
```bash
contextforge session decide "Use RS256 over HS256 — supports key rotation without shared secret"
contextforge session decide "Store public key in env var, not in repo"
# Decisions appear in session.md and are visible to every subsequent tool session
```

---

### 5. Semantic Code Context / 4–12x Token Efficiency `[Phase 2]`

**What it does:** Instead of pasting entire files into the AI prompt, the knowledge graph sends only the relevant nodes — the function, its callers, the ADR that motivated its design, the table it reads from. Engineers get better answers with 80% less context overhead.

**How it works:** ContextForge builds an org-wide knowledge graph (Neo4j) mapping Files → Functions → Services → Endpoints → Tables → PRDs → ADRs → Tickets. When an AI tool needs context, the graph returns a targeted subgraph instead of raw file dumps. Local snapshots serve 80% of queries; deep-fetches cover the rest.

**How to use it:** Automatic once Phase 2 is deployed — the daemon swaps the context-loading strategy from file-based to graph-based transparently.

**Cost impact:** $0.75/query (naïve RAG) → ~$0.064/query (graph snapshot). At 100 engineers: **$30K/month → $2.5K/month**.

---

### 6. Per-Engineer Memory Snapshots `[Phase 2]`

**What it does:** The AI tools you use "remember" patterns from your previous sessions — your preferred code style, modules you know well, decisions you've made before — and apply that personal context without you re-stating it every session.

**How it works:** The daemon maintains a per-engineer overlay in `.contextforge/personal/` (gitignored), updated continuously from session activity. The knowledge graph merges the personal overlay with the org graph to produce a personalized context slice for each query.

**How to use it:** Passive — builds automatically from your sessions. You can inspect your snapshot with `contextforge status --personal` (Phase 2 CLI extension).

---

### 7. Autonomous Code Generation `[Phase 3]`

**What it does:** ContextForge proposes complete, org-compatible code changes — not just suggestions, but full implementations that respect your architecture, patterns, and existing conventions — and deploys them after explicit human confirmation.

**How it works:** The Autonomous Coding Engine queries the knowledge graph for relevant context (function signatures, ADRs, similar implementations), generates a diff using Claude Opus, runs it against org lint/test gates, and presents it for human review. No change lands without confirmation. Every generated change is logged with the AI reasoning that produced it.

**How to use it:**
```bash
contextforge forge "Add rate limiting to POST /api/auth/login using the existing Redis middleware pattern"
# AI proposes a diff → you review → confirm or reject
# Forge only ships when you type: contextforge forge --confirm <job-id>
```

---

### 8. Org-Compatible Deploy `[Phase 3]`

**What it does:** Forge-generated code runs against your org's own CI gates (lint, type-check, tests, security scan) before you ever see it — so what you confirm is already known-good by your standards.

**How it works:** The Autonomous Coding Engine has a configurable gate pipeline defined in `.contextforge/config.json`. Before presenting a diff, it runs the gate and blocks on failure. The diff is only surfaced when all gates pass.

**How to use it:** Configure gates in `config.json` once:
```json
"forge": { "gates": ["npm run lint", "npm run test", "npm run typecheck"] }
```
After that, every `contextforge forge` output is pre-validated.

---

## Product Manager

---

### 9. Context-Aware Prototyping `[Phase 2]`

**What it does:** A PM with a feature idea can instruct any AI tool to prototype it — and the AI already knows the existing data models, API patterns, component library, and tech constraints before the PM types a single line of context.

**How it works:** Phase 2 exposes the org knowledge graph to any UCMP-compliant tool via the local snapshot. When a PM opens a repo in Claude Code and says "prototype a dark mode toggle for the settings page," the AI already has the component hierarchy, theme system, and Tailwind setup in context — without the PM explaining it.

**How to use it:** After running `contextforge init` on the repo, instruct the AI as you normally would. The knowledge graph context is injected automatically. No prompt engineering needed.

---

### 10. Living Documentation `[Phase 4]`

**What it does:** After a feature ships, ContextForge automatically annotates the original PRD with what actually got built — which spec decisions were implemented as written, which were changed, and why — creating a permanent bridge between intent and implementation.

**How it works:** The Living Docs engine monitors merged PRs, walks the associated code changes, and uses the decision trail from `session.md` to generate structured annotations appended to the source PRD. Annotations are append-only and timestamped. The PRD is never overwritten.

**How to use it:** Automatic once Phase 4 is deployed. PMs can configure annotation depth in the dashboard. New annotations appear within 24 hours of a PR merge.

---

### 11. PRD Auto-Annotation `[Phase 4]`

**What it does:** Every section of a PRD gets a "What shipped" block appended after the feature lands — showing the exact code location, the decisions that diverged from spec, and the engineer who made each call.

**How it works:** The annotation engine maps PRD requirements → SPECIFIED_BY edges in the knowledge graph → the code nodes that implement them → the decisions recorded in session.md during implementation. It generates a structured diff between "what the PRD said" and "what the code does."

**How to use it:** Link your PRD to the repo in `CONTEXT.md`:
```yaml
prd_url: https://notion.so/your-prd-link
```
Annotations are then written back to the same document automatically after each feature PR merges.

---

### 12. L1–L2–L3 Sync Closure `[Phase 4]`

**What it does:** Eliminates the eternal disconnect between strategy docs (L1), PRDs (L2), and actual code (L3). Every layer stays traceable to every other layer — for the first time.

**How it works:** The knowledge graph maintains `MOTIVATED_BY` edges (code → PRD → strategy doc) and `SPECIFIED_BY` edges (code → PRD). Phase 4 closes the loop by writing back from code → PRD automatically. Any divergence triggers a dashboard alert: "This PRD section hasn't been annotated 30 days after the feature shipped."

**How to use it:** Connect your doc system (Notion, Confluence, Linear) via the Nango/Unified connector in the dashboard settings. After that, sync happens automatically.

---

## Engineering Manager

---

### 13. Session Timeline Dashboard `[LIVE]`

**What it does:** See every active AI coding session across your team — what's being worked on, what tool, what branch, what decisions were made, and what's left open — without asking anyone.

**How it works:** Engineers run `contextforge push` (or it runs automatically via the daemon) to send their session state to the dashboard. The dashboard groups sessions by org and repo, showing the 50 most recent. Each card shows the full context of that session: intent, tool handoff trail, decision count, open thread count.

**How to use it:**
1. Start the dashboard: `cd packages/dashboard && next dev -p 4141`
2. Engineers run `contextforge push` from their repos (or automate via git hooks)
3. Open `http://localhost:4141` — your team's sessions appear in real time

---

### 14. Cross-Tool Visibility `[LIVE]`

**What it does:** See exactly which AI tool each engineer is using at any moment, which tool handed off to which, and how context is flowing across tool switches on a given feature.

**How it works:** Every tool switch is recorded in `## Tool Trace` in `session.md` and surfaced on the session card in the dashboard as a handoff trail (e.g., `cursor → claude-code`).

**How to use it:** Visible automatically on every dashboard session card — no additional setup required.

---

### 15. Onboarding Acceleration `[LIVE → Phase 2]`

**What it does:** A new hire who checks out a ContextForge-initialized repo gets full codebase context — architecture, patterns, critical constraints, recent decisions — before they write their first line.

**How it works (Live):** `CONTEXT.md` contains stable architectural context. Any UCMP tool reads it at session start. New engineers are instantly oriented to what the repo does, what patterns to follow, and what never to touch — without asking a teammate.

**How it works (Phase 2):** With the knowledge graph live, ramp time is projected to drop from 6–8 weeks to 2–3 weeks. The graph answers questions new hires would otherwise need to escalate — "which service owns this table?", "why was this pattern chosen?" — and the personal memory snapshot tracks their progress to personalize context delivery over time.

**Phase 2 caveat:** The 2–3 week ramp target requires the knowledge graph (Phase 2, Month 3–8). Phase 1 Live improves orientation quality but does not guarantee this outcome without the graph.

**How to use it:**
```bash
# When onboarding a new hire, point them to the repo
git clone <repo>
cd <repo>
# They open any AI tool — CONTEXT.md is automatically read
# No extra steps required
```

---

### 16. Institutional Memory Preservation `[LIVE → Phase 2]`

**What it does:** When an engineer leaves the team, their architectural decisions, known gotchas, and context about the systems they owned stay in the codebase — permanently queryable by the AI tools their successors use.

**How it works (Live):** `## Decisions Made` in `session.md` is append-only and committed to git. Every decision survives in version history. Tools reading the repo surface past decisions as context.

**How it works (Phase 2):** The knowledge graph indexes all historical decisions, links them to the code they influenced, and surfaces them automatically when an engineer touches related code — even years later.

**How to use it:** No setup. Decisions recorded during AI sessions persist automatically in git history and (in Phase 2) in the knowledge graph.

---

### 17. AI Cost Governance `[Phase 2]`

**What it does:** Track how much your team is spending on AI tool tokens, identify inefficient usage patterns (e.g., large file dumps on every prompt), and measure the ROI of ContextForge's efficiency improvements.

**How it works:** The Phase 2 dashboard adds a Cost Intelligence view: per-engineer token spend, query-by-query cost before/after graph-based context, and a projected savings calculator. The knowledge graph's local snapshot serving (80% of queries answered locally, free) is the primary cost lever.

**How to use it:** Available automatically in the Phase 2 dashboard upgrade. No additional instrumentation required — cost data is inferred from the daemon's context-serving logs.

---

## Tech Lead / Architect

---

### 18. Org Knowledge Graph `[Phase 2]`

**What it does:** A queryable, visual map of everything in your codebase — every function, class, service, endpoint, table, and their relationships — plus the ADRs, PRDs, and tickets that motivated each architectural decision.

**How it works:** The Phase 2 daemon runs Tree-sitter AST parsing on every file in the monorepo, builds a Neo4j graph of all nodes and edges (CALLS, IMPORTS, IMPLEMENTS, SPECIFIED_BY, MOTIVATED_BY, OWNED_BY), and keeps it live-updated within 5 minutes of any commit.

**Node types:** File, Function, Class, Module, Service, Endpoint, Table, StrategyDoc, PRD, RFC, ADR, Ticket, Person, Team, Concept

**Edge types:** CALLS, IMPORTS, IMPLEMENTS, SPECIFIED_BY, MOTIVATED_BY, OWNED_BY, AUTHORED, REVIEWED, SIMILAR_TO, MODIFIED_BY

**How to use it:**
```bash
# Verify graph is current (Phase 2 CLI)
contextforge graph status

# Query the graph
contextforge graph "what services does the payments service call?"
contextforge graph "which PRD specified the refund webhook?"
```

---

### 19. Cross-Service Impact Analysis `[Phase 2]`

**What it does:** Before touching a shared library or service interface, understand the full blast radius — every downstream caller, every team that owns them, every test suite that would be affected.

**How it works:** The knowledge graph's CALLS and IMPORTS edges enable transitive impact queries. The Phase 2 CLI exposes `contextforge impact <file>` which walks the graph and returns a ranked list of affected nodes, their owners, and their last-modified sessions.

**How to use it:**
```bash
contextforge impact src/auth/middleware.ts
# → Outputs: 14 callers across 3 services, 2 teams, last modified by arjun@acme.dev 3 days ago
```

---

### 20. ADR / RFC in Every AI Session `[Phase 2]`

**What it does:** When an engineer asks Claude Code to modify a service, the AI automatically includes the ADRs and RFCs that govern that service in its context — preventing well-intentioned code that contradicts a strategic architectural decision.

**How it works:** The knowledge graph's MOTIVATED_BY edges link code nodes to the strategy docs that motivated them. Phase 2 context injection includes the relevant ADR/RFC content in the AI's working memory for every query that touches governed code.

**How to use it:** Tag code with the governing ADR in `CONTEXT.md`:
```yaml
governed_by:
  - ADR-0042-auth-strategy
  - RFC-019-data-isolation
```
The graph picks up these links automatically after re-indexing.

---

## CTO / VP Engineering

---

### 21. Total Cost of Ownership Reduction `[Phase 2]`

**What it does:** Reduce your org's AI tooling cost by 4–12x without reducing capability — by replacing expensive large-context RAG queries with targeted graph-snapshot queries.

**How it works:**
| Approach | Cost/Query | Cost @ 100 engineers |
|---|---|---|
| Naïve (whole-file RAG) | ~$0.75 | ~$30K/month |
| ContextForge (graph snapshot) | ~$0.064 | ~$2.5K/month |
| **Savings** | **up to 12x** | **~$27.5K/month** |

*Actual savings range from 4–12x depending on repo size and query patterns. Measured in Phase 2 pilots.*

The 80/20 split: 80% of queries answered from local snapshots (free); 20% require deep-fetch (billed at normal token rates, but targeted to the relevant subgraph).

**How to use it:** Phase 2 deployment. The cost reduction is automatic once graph indexing is active — no change to engineer workflows.

---

### 22. Compliance & AI Audit Trail `[LIVE → Phase 3]`

**What it does:** Every AI-generated or AI-assisted code change is traceable: which session produced it, which tool, which engineer confirmed it, what context the AI had at the time.

**How it works (Live):** `session.md` records every file touched, every decision made, and every tool switch. Committed to git, this is a tamper-evident log of every AI-assisted action in the session. The dashboard dashboard surfaces this per-session.

**How it works (Phase 3):** Forge-generated changes carry a structured audit record: prompt used, context subgraph at generation time, engineer who confirmed, CI gate results. Exportable for SOC2 / compliance review.

**How to use it (Live):** Already active. Every `contextforge init`-ed repo produces an audit trail in git history.

---

### 23. Competitive Moat via Cumulative Intelligence `[Phase 2 → ongoing]`

**What it does:** The longer ContextForge runs, the smarter every AI session becomes — because the knowledge graph accumulates decisions, patterns, and org-specific context that no competitor can replicate without the same history.

**How it works:** The knowledge graph is a compounding asset. Each session adds decisions, file relationships, and team-specific patterns. After 6 months, a new engineer with ContextForge has access to thousands of recorded decisions and cross-service relationships that took years to accumulate. A new competitor cannot start with this graph.

**How to use it:** Keep ContextForge running. The graph value compounds automatically over time.

---

## CISO / Security

---

### CISO-1. Tamper-Evident AI Audit Trail `[LIVE]`

**What it does:** Every AI-assisted action in a ContextForge-initialized repo is recorded in a tamper-evident log committed to git — which tool was used, which files were touched, which decisions were made, by whom, when. Exportable for compliance reviews.

**How it works:** `session.md` is committed to git after each session. Git's content-addressed history means every entry is cryptographically tied to the commit chain — you can verify nothing was altered after the fact. The dashboard surfaces per-session audit records with tool, user, timestamp, and decision trace.

**How to use it:** Already active for any repo that runs `contextforge init`. For compliance export, use `git log --follow .contextforge/session.md` or query sessions via the dashboard API.

---

### CISO-2. Privacy Controls via Exclude Paths `[LIVE]`

**What it does:** Prevents sensitive file paths (credentials, PII-containing configs, secrets directories) from ever appearing in session logs, regardless of which AI tool touches them.

**How it works:** The `privacy.exclude_paths` list in `.contextforge/config.json` accepts glob patterns. Any file path matching a pattern is silently excluded from `## Files Touched` and Tool Trace entries. Enforced by all UCMP-compliant adapters. Personal overlays in `.contextforge/personal/` are gitignored by default.

**How to use it:**
```json
// .contextforge/config.json
"privacy": {
  "redact_secrets": true,
  "exclude_paths": ["**/.env*", "**/secrets/**", "**/credentials/**"]
}
```

---

### CISO-3. Telemetry Off by Default `[LIVE]`

**What it does:** ContextForge sends zero telemetry by default. No session content, file paths, or decision text leaves the repo unless the team explicitly opts in.

**How it works:** `telemetry.opt_in` in `config.json` MUST default to `false` per the UCMP spec. Tools MUST NOT transmit telemetry data until explicitly enabled. The UCMP spec (§10) mandates this as a protocol-level requirement — non-compliant adapters fail conformance.

**How to use it:** No action needed — telemetry is off by default. If your org wants aggregate usage analytics (session counts, tool distribution — not content), set `"telemetry": { "opt_in": true }` in `config.json` after a DPA review.

---

### CISO-4. On-Prem & Self-Hosted `[Phase 3]`

**What it does:** For orgs that cannot route AI session data through a SaaS dashboard, ContextForge's full stack — including the dashboard, knowledge graph, and push endpoint — can be deployed entirely within your infrastructure.

**How it works (Phase 1):** The UCMP protocol itself is already fully on-prem — it's just files in git, no external calls. The dashboard and push endpoint are the only components that require a server.

**How it works (Phase 3):** Full self-hosted deployment package: Docker-compose for the dashboard + API server + graph DB, with your own auth provider (SAML/OIDC). SOC 2 Type II audit completed by Phase 3 general availability.

---

## DevEx / Platform Team

---

### 24. 5-Tool Adapter Deployment `[LIVE]`

**What it does:** Install UCMP context injection across all AI tools used in the org — in a single command per repo, or org-wide via a script.

**How it works:** Each adapter injects a marker-delimited block into the tool's rules file (idempotent — safe to run repeatedly). The block instructs the tool to read `.contextforge/session.md` at session start. Supported: Claude Code (`CLAUDE.md`), Cursor (`.cursorrules`), GitHub Copilot (`.github/copilot-instructions.md`), Cline (`.clinerules`), Continue.dev (`~/.continue/config.json`).

**How to use it:**
```bash
contextforge install --all        # install all 5 adapters
contextforge install --tool cline # install one specific adapter
contextforge status               # verify adapter state per repo
```

---

### 25. Custom Adapter Development `[LIVE]`

**What it does:** Add UCMP support to any AI tool not on the default list — a JetBrains plugin, a custom internal AI assistant, a Windsurf integration — in under 100 lines of TypeScript.

**How it works:** The `ToolAdapter` interface defines exactly what a Level 1 (read) and Level 2 (read + write) adapter must implement: `install()`, `uninstall()`, `isInstalled()`, `health()`. The `upsertBlock()` / `removeBlock()` utilities handle the marker-delimited injection pattern. Ship it as a package extending `@contextforge/adapters`.

**How to use it:**
```typescript
import { ToolAdapter, upsertBlock } from '@contextforge/adapters';
export class MyToolAdapter implements ToolAdapter {
  readonly name = 'my-tool';
  async install(repoPath: string) { /* inject block */ }
  // ...
}
```
Then register in `contextforge install` config.

---

### 26. Usage Analytics `[LIVE → Phase 2]`

**What it does:** See which AI tools are actually being used by your team, where context is flowing, and which repos have the highest session activity — without instrumenting anything yourself.

**How it works (Live):** The dashboard timeline shows every pushed session with tool, user, repo, and timestamp. The `/api/sessions` endpoint exposes session data as JSON for custom integrations.

**How it works (Phase 2):** A dedicated Analytics tab in the dashboard shows: sessions per engineer per week, tool distribution, average decisions per session, cross-tool handoff frequency, and repos with highest AI activity.

**How to use it (Live):** Session data is available via the dashboard REST API. Export as JSON from the dashboard settings, or integrate via the API using your API key.

---

## Frequently Asked Questions

**What does ContextForge cost?**

The UCMP protocol is free and open source (MIT). For teams that want the session dashboard, knowledge graph intelligence, and autonomous coding engine:

| Tier | Price | What's included |
|---|---|---|
| Free (UCMP) | $0 | Open protocol, CLI, all 5 adapters — self-hosted |
| Starter | $19/dev/mo | Dashboard + API key auth + session timeline |
| Growth | $45/dev/mo | Starter + knowledge graph + token analytics + team insights |
| Enterprise | Custom | Growth + on-prem option + SOC 2 + SAML + dedicated support |

First 30 days free for Starter and Growth. Volume discounts apply at 200+ seats.

---

**Does this require engineers to change their workflow?**

The read path requires zero workflow change. Tools just start reading `.contextforge/session.md` because `contextforge init` added a single instruction to their existing rules file. Engineers who choose to write decisions and handoff summaries get compounding value — but it's optional, not mandated.

**Does ContextForge work with on-prem / air-gapped environments?**

The UCMP protocol itself is fully on-prem — it's just files in git. The dashboard and knowledge graph can be self-hosted. Cloud SaaS is available for teams that prefer it. Full on-prem is planned for Phase 3.

**Does the AI actually write code autonomously (Phase 3)?**

Yes — but with a mandatory human confirmation gate. Forge proposes a complete diff, runs it through your CI gates, and presents it for review. No code lands without a human typing `contextforge forge --confirm <job-id>`. The gate is not optional and cannot be disabled.

**What happens to the data when an engineer leaves?**

Their session history stays in git (committed `session.md` files) and in the knowledge graph (their decisions, file relationships, authored nodes). The AI tools their successors use surface this history as context automatically. Institutional memory doesn't walk out the door.

**Is UCMP a proprietary protocol?**

No. The Universal Context Memory Protocol is published as an open standard under the MIT license at `ucmp.dev/spec/0.1`. Any tool can implement UCMP support without a commercial relationship with ContextForge. The protocol is free; the graph intelligence layer and autonomous coding engine are the paid products.

**How long does it take to see value?**

- **Day 1:** Any engineer who runs `contextforge init` on a repo gets cross-tool continuity immediately.
- **Week 1:** The dashboard shows the team's in-flight sessions. Colleagues can hand off without a Slack thread.
- **Month 1:** The decision trail starts to accumulate value — new engineers are onboarded to modules with recorded decisions.
- **Phase 2 (Month 3–8):** The knowledge graph is live. Token costs drop 4–12x. Context quality improves across every session.

---

*This document covers ContextForge v1.0 (UCMP Phase 1, live) and the Phase 2–4 roadmap (Context Intelligence, Autonomous Coding, Living Documentation). Phases 2–4 are conditional on binding conditions defined in PRD-CF-001. Capabilities marked [Roadmap] are subject to change.*

*Questions: contact the ContextForge product team or see `PRD-CF-001-contextforge-v1.md` for the full technical and commercial specification.*
