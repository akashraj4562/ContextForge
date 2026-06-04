# ContextForge vs AI-Dev-Cortex — Competitive Analysis
**Date:** 2026-06-04  
**Purpose:** Strategic reference. Understand what AI-Dev-Cortex does, where ContextForge overlaps, and which of its patterns are worth pulling into the ContextForge roadmap.  
**Source:** AI-Dev-Cortex Genesis Prompt (reviewed 2026-06-04)

---

## What AI-Dev-Cortex Is

A **forkable GitHub template repo** — a "genesis prompt" you paste into any AI assistant to generate a complete squad-level AI automation toolkit. The output is a directory of files that a dev team forks, fills in `squad.config.yaml`, runs `setup.sh`, and then uses.

Key characteristics:
- **Python-first** for all automation scripts (standard library + pyyaml + requests only)
- **Jira/Azure DevOps/CodeCommit-integrated** — built for enterprise dev toolchains
- **Devin-native** — ships Devin playbooks + knowledge notes via Devin API
- **Feature-flag driven** — 20+ independently toggleable optimizations in `squad.config.yaml`
- **Context continuity** via `.context/session-log.jsonl` (append-only JSON log)
- **Knowledge graph** in plain YAML (no DB, no server required)
- **Zero infrastructure** — pure files, works on any machine

---

## Side-by-Side Comparison

| Dimension | ContextForge | AI-Dev-Cortex |
|---|---|---|
| **Core abstraction** | `session.md` — structured Markdown in git | `session-log.jsonl` — append-only JSON log |
| **Protocol standard** | UCMP — open spec, third parties can implement | Proprietary template — no formal spec |
| **Context format** | Human-readable YAML frontmatter + Markdown | Machine-readable JSON lines |
| **Cross-tool sync** | Protocol-level: any compliant tool reads the same file | Instruction files per tool (CLAUDE.md, copilot-instructions, windsurf rules) |
| **Tool adapters** | 5 typed adapters with install/uninstall/health lifecycle | 4 native instruction files (advisory, no install lifecycle) |
| **Enforcement** | Daemon + git hooks (via adapters) | 4 layers: pre-commit hook, CI gate, Claude hooks, instruction files |
| **CI gate** | Not built yet | Built (`context-sync-gate.yml`) |
| **Knowledge graph** | Phase 2 — Neo4j, AST-parsed, queryable | Phase 1 — YAML file, BFS traversal, keyword matching |
| **Token optimization** | Phase 2 — 4–12x via graph snapshot serving | 12 independently flagged strategies (tiered loading, compression, sliding window, etc.) |
| **Session continuation** | `session.md` carries state natively via Handoff Summary | Explicit continuation tokens (`session_continuation.py`) |
| **Dead-end tracking** | Not built (decisions trail only) | First-class citizen in `GRAPH.yaml` + query engine |
| **Jira integration** | Not built | Deep — story enrichment, sprint analysis, backlog grooming |
| **Dashboard** | Next.js + Supabase (deployed, auth-gated) | Self-generated HTML from knowledge files (no auth) |
| **On-prem** | Phase 3 | Native — pure files, no servers needed |
| **Devin support** | Not built | Native — skills, playbooks, Devin API integration |
| **Release notes / ADRs** | Phase 4 (Living Docs) | Built (`adr_capture.py`, `release_notes_generator.py`) |
| **Skill gap detection** | Not built | Built (`skill_gap_detector.py`) |
| **Meeting notes** | Not built | Built (`meeting_notes_generator.py`) |
| **Multi-agent context sizing** | Not built | Built (agent_context_profiles — Devin:full, Claude:standard, Copilot:minimal) |
| **Setup complexity** | `contextforge init` (one command) | `setup.sh` (one command, but heavier) |
| **Language** | TypeScript monorepo (typed, tested, 52 tests) | Python scripts + bash (lightweight, portable) |
| **Infrastructure** | Supabase for dashboard (optional) | Zero — pure files |
| **Pricing model** | Free protocol + paid dashboard/graph | Free template (open source) |
| **LSP/standard play** | Yes — UCMP designed as open standard for all tools | No — template, not a protocol |
| **Moat** | Graph + memory = switching cost + network effects | None — trivially forkable by design |

---

## What AI-Dev-Cortex Does Better (Honest Assessment)

1. **Enforcement is real.** Four-layer enforcement (pre-commit hook + CI gate + Claude hooks + instruction files) means context logging actually happens. ContextForge's enforcement is currently advisory — adapters inject instructions but don't block git commits.

2. **Dead-end tracking.** Recording what was tried and failed is a first-class concept in AI-Dev-Cortex's knowledge graph. ContextForge's `## Decisions Made` captures what was decided, not what failed. This is a gap — AI tools can repeat expensive dead-ends.

3. **Token optimization ships now.** Tiered loading, sliding window, continuation tokens, agent context profiles — all built and feature-flagged. ContextForge's efficiency story requires Phase 2.

4. **Zero infrastructure.** For teams that can't provision Supabase or run a server, AI-Dev-Cortex works on day one. ContextForge's dashboard requires Supabase; its knowledge graph requires Neo4j + Qdrant.

5. **Jira is deeply wired.** Story enrichment, sprint analysis, backlog grooming are built. ContextForge doesn't touch the issue tracker.

6. **ADR auto-capture ships now.** ContextForge plans to close L1-L3 sync in Phase 4. AI-Dev-Cortex captures architectural decisions from session logs today.

---

## What ContextForge Does Better

1. **Open protocol.** UCMP is a spec. Any tool can implement it without a commercial relationship. AI-Dev-Cortex is a template — every team gets their own fork with no shared ecosystem.

2. **Human-readable.** `session.md` is meaningful without any tool or viewer. A developer can open it in any text editor and understand their session. `session-log.jsonl` requires tooling to parse.

3. **LSP-style distribution moat.** The UCMP standard gives ContextForge presence in every repo that adopts it. As more tools implement UCMP natively, ContextForge gains distribution without direct sales.

4. **Real product with a revenue model.** ContextForge has tiers, a dashboard, API key auth, and a roadmap to a graph + autonomous coding engine. AI-Dev-Cortex is a free template.

5. **Typed, tested codebase.** 52 tests, TypeScript strict, clean typechecks. AI-Dev-Cortex is generated Python — quality depends on the LLM that generated it.

6. **Tool lifecycle management.** Adapters have `install()`, `uninstall()`, `isInstalled()`, `health()`. AI-Dev-Cortex instruction files are static — no way to verify they're actually active.

---

## Proposals for ContextForge (Patterns Worth Stealing)

Ranked by impact vs. effort to pull into the existing Phase 1 codebase:

### Pull Forward to Phase 1 (Zero New Infrastructure)

| # | Proposal | What AI-Dev-Cortex does | ContextForge implementation |
|---|---|---|---|
| 1 | **CI gate** | `context-sync-gate.yml` fails PRs if session.md wasn't updated | Ship a `contextforge-ci-gate.yml` GitHub Action template that `contextforge init` writes to `.github/workflows/` |
| 2 | **Dead-end tracking** | `GRAPH.yaml:dead_ends` + `query_knowledge_graph.py deadends` | Add `## Dead Ends` section to UCMP 0.2 spec + `contextforge session deadend "<what-failed>"` CLI command |
| 3 | **Knowledge freshness alert** | `knowledge_freshness_check.py` flags CONTEXT.md > 90 days old | Dashboard card: "CONTEXT.md last reviewed X days ago" warning if > 30 days |

### Phase 2 Additions (Informed by AI-Dev-Cortex)

| # | Proposal | Source pattern | Impact |
|---|---|---|---|
| 4 | **Agent context profiles** | Devin=full, Claude=standard, Copilot=minimal context depth | Adapters should size injected context block by tool capability, not one-size-fits-all |
| 5 | **Session continuation tokens** | `session_continuation.py` — structured compact token at session end | Formalize Handoff Summary as a machine-parseable token format in UCMP 0.2 |
| 6 | **Tiered knowledge loading** | Load only relevant CONTEXT.md sections by task | As CONTEXT.md grows, the full-file injection becomes wasteful |
| 7 | **Jira/Linear ticket linking** | Story enrichment, session → ticket association | Session frontmatter should support optional `ticket_id` field; Phase 2 CLI links sessions to tickets |
| 8 | **Release notes from sessions** | `release_notes_generator.py` | Lower lift than full Living Docs; auto-generate changelogs from `## Decisions Made` + merged PRs |

### Phase 3+ (Longer Horizon)

| # | Proposal | Notes |
|---|---|---|
| 9 | **ADR auto-capture** | Auto-promote flagged decisions from session.md to formal ADRs stored in `.contextforge/decisions/` |
| 10 | **Devin adapter** | Devin's write path is fundamentally different (autonomous agent, not interactive) — needs a Devin-specific UCMP adapter + playbook format |
| 11 | **Skill gap detection** | Cross-session analysis of decision patterns to surface training needs; valuable for EM persona |

---

## Strategic Verdict

AI-Dev-Cortex is a **horizontal Swiss Army knife** for a squad — lots of tools, no infrastructure, zero lock-in. ContextForge is a **vertical protocol + product** — less breadth today, but the open standard play and graph moat are building something AI-Dev-Cortex structurally cannot.

The right move is to steal the best **enforcement and tracking patterns** (CI gate, dead-end tracking, knowledge freshness) into Phase 1, and use the **token optimization and Jira integration** patterns to inform Phase 2 scope.

Neither product is head-on competition: AI-Dev-Cortex targets squads that want zero-infra automation today. ContextForge targets engineering orgs that want a durable intelligence layer. A team could use both.
