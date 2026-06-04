# Universal Context Memory Protocol (UCMP) — Version 0.1

**Status:** Draft Specification  
**Date:** 2026-06-04  
**License:** MIT  
**Authors:** ContextForge Project  
**Repository:** https://github.com/contextforge/contextforge  
**Canonical URL:** https://ucmp.dev/spec/0.1  

---

## Abstract

UCMP (Universal Context Memory Protocol) defines a file-based protocol for maintaining persistent session state across AI coding tools. A UCMP-compliant repository contains a `.contextforge/` directory with plain-text files — YAML frontmatter + Markdown body — that any compliant tool can read and write. UCMP enables seamless context handoff between tools (e.g., GitHub Copilot → Claude Code) and across devices (via git commit/pull), without requiring any shared server, API, or plugin ecosystem.

---

## 1. Introduction

Modern software development increasingly involves multiple AI coding assistants used in parallel or succession — Copilot for autocomplete, Claude Code for complex refactors, Cursor for pair-programming sessions. Each tool starts every session from scratch: re-reading the same files, re-deriving the same context, and discarding the decisions and threads left by the previous tool.

UCMP solves this by specifying a shared session state format that lives in the repository itself. It is intentionally simple: plain text files that require no special parsing infrastructure, can be committed to git, and can be read by any text-aware tool.

### Design principles

- **Human-readable** — `session.md` is meaningful without any tool or viewer
- **Git-native** — designed to be committed and synced via standard git workflows  
- **Append-safe** — tools append to lists; they do not overwrite each other's sections
- **Tool-agnostic** — no tool-specific metadata; any compliant tool can consume any session
- **Minimal surface** — 3 files, well-defined schemas, no binary formats

### Relationship to MCP

UCMP and Anthropic's Model Context Protocol (MCP) operate at different layers and are complementary. See Appendix B for a comparison.

---

## 2. Terminology

The key words "MUST", "MUST NOT", "REQUIRED", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" are to be interpreted as described in RFC 2119.

- **Repository** — a git repository; the unit UCMP operates on
- **Session** — a period of AI-assisted work on a repository by a specific tool on a specific device
- **Tool** — an AI coding assistant (e.g., Claude Code, GitHub Copilot, Cursor, Cline)
- **Adapter** — a per-tool integration that teaches the tool to read and write UCMP files
- **Handoff** — the transition when one tool finishes and another begins; UCMP preserves state across handoffs
- **Daemon** — an optional background process that monitors file changes and updates `session.md` in real time

---

## 3. Directory Structure

A UCMP-initialized repository MUST contain a `.contextforge/` directory at the repository root with the following layout:

```
<repo-root>/
  .gitignore                    ← MUST list personal/ and cache/ subdirs
  .contextforge/
    session.md                  ← REQUIRED (committed): live session state
    CONTEXT.md                  ← REQUIRED (committed): stable repo context
    config.json                 ← REQUIRED (committed): UCMP configuration
    decisions/                  ← OPTIONAL (committed): archived decisions
      README.md
    personal/                   ← MUST be gitignored: per-user overlays
    cache/                      ← MUST be gitignored: tool-local cache files
```

`.contextforge/personal/` and `.contextforge/cache/` MUST appear in `.gitignore`. All other files under `.contextforge/` are intended to be committed and shared across the team.

---

## 4. session.md Specification

`session.md` is the core UCMP file. It records live session state and is updated as work progresses. It is the primary input that tools read at session start and the primary output they write at session end.

### 4.1 Frontmatter

`session.md` MUST begin with YAML frontmatter delimited by `---` lines. All REQUIRED fields MUST be present on every write.

| Field | Type | Required | Description |
|---|---|---|---|
| `ucmp_version` | string | REQUIRED | Semver string, e.g. `"0.1.0"` |
| `session_id` | UUID v4 | REQUIRED | Stable identifier — never changes for the lifetime of a session |
| `started` | ISO 8601 | REQUIRED | Timestamp when this session was first created |
| `last_updated` | ISO 8601 | REQUIRED | Updated on every write to this file |
| `active_tool` | ToolName | REQUIRED | The tool that currently owns this session |
| `prior_tool` | ToolName \| null | REQUIRED | Tool that ran the previous session; null if none |
| `prior_session` | UUID v4 \| null | REQUIRED | `session_id` of the immediately prior session; null if none |
| `device` | string | REQUIRED | Hostname of the current machine |
| `user` | string | REQUIRED | git config `user.email` |
| `branch` | string | REQUIRED | Current git branch name |
| `commit_at_start` | string | REQUIRED | Short SHA of HEAD when session was created |

Timestamps MUST be ISO 8601 with UTC timezone (e.g., `2026-06-04T14:32:00.000Z`). Timezone offsets (e.g., `+05:30`) are acceptable but UTC is RECOMMENDED.

### 4.2 Body Sections

The body MUST contain the following Markdown sections. Section headings MUST match exactly (case-sensitive). Sections MUST appear in the order listed.

#### `## Intent`

Free-form text (single paragraph) describing what the current session is trying to accomplish. SHOULD be written in plain English. Placeholder when empty: `_Not set._`

#### `## Files Touched (this session)`

Bulleted list of files modified during the session. Each entry MUST follow:

```
- <relative-path> (<action>) at <ISO 8601 timestamp>
```

Where `<action>` is exactly one of: `edited`, `created`, `deleted`, `renamed`.

Example:
```
- src/auth/middleware.ts (edited) at 2026-06-04T14:32:00.000Z
- src/auth/jwt.ts (created) at 2026-06-04T14:35:10.123Z
```

If a file is touched multiple times, only the most recent entry for that path MUST be retained (upsert by path). Placeholder when empty: `_None yet._`

#### `## Decisions Made`

Bulleted list of significant decisions made during the session. Each entry MUST follow:

```
- <ISO 8601 timestamp>: <decision text>
```

Decisions are append-only. Implementations MUST NOT edit or remove a decision once written. Placeholder: `_None yet._`

#### `## Open Threads`

Bulleted list of unresolved questions or concerns left for a future session. Each entry MUST follow:

```
- <text>
```

#### `## Next Intended Step`

Single paragraph. Describes what the next concrete action should be when work resumes. Written by the outgoing tool at session end. The incoming tool SHOULD surface this prominently. Placeholder: `_Not set._`

#### `## Tool Trace (last 50 events)`

Structured event log. Hard limit: 50 entries; oldest entries are dropped when the limit is exceeded. Each entry MUST follow:

```
- <ISO 8601 timestamp> [<tool_or_user>] <event text>
```

Where `<tool_or_user>` is a canonical ToolName (§7) or the literal string `user`.

Example:
```
- 2026-06-04T14:30:00.000Z [user] switched to claude-code
- 2026-06-04T14:30:01.100Z [claude-code] opened src/auth/middleware.ts
```

Placeholder: `_No events yet._`

#### `## Handoff Summary` (OPTIONAL)

Written by the outgoing tool at session end. Concise (2–5 sentences) summary: what was being worked on, key decisions made, files changed, and the next step. MUST NOT exceed 1,000 characters. The incoming tool SHOULD display this to the user before beginning work.

### 4.3 Example `session.md`

```markdown
---
ucmp_version: 0.1.0
session_id: a3f8b2c1-0d4e-4f5a-b6c7-d8e9f0a1b2c3
started: 2026-06-04T14:00:00.000Z
last_updated: 2026-06-04T16:30:00.000Z
active_tool: claude-code
prior_tool: cursor
prior_session: 91f7e6d5-c4b3-4a29-8f18-e7d6c5b4a3f2
device: akash-macbook.local
user: akash@example.com
branch: feat/auth-refactor
commit_at_start: a4f2c8d
---

## Intent

Refactor the auth middleware to use RS256 JWT signing instead of HS256.

## Files Touched (this session)

- src/auth/middleware.ts (edited) at 2026-06-04T14:32:00.000Z
- src/auth/jwt.ts (created) at 2026-06-04T15:10:22.456Z

## Decisions Made

- 2026-06-04T14:45:00.000Z: Use RS256 over HS256 — supports asymmetric key rotation without shared secret distribution.
- 2026-06-04T15:30:00.000Z: Store public key in environment variable, not in repo.

## Open Threads

- Need to migrate existing sessions — confirm expiry policy with product team.
- Check if mobile clients support RS256 verification.

## Next Intended Step

Update token validation in src/api/routes/user.ts to use the new RS256 verifier.

## Tool Trace (last 50 events)

- 2026-06-04T14:00:00.000Z [user] switched to cursor
- 2026-06-04T16:28:00.000Z [user] switched to claude-code

## Handoff Summary

Working on: auth middleware RS256 refactor. Decisions: RS256 for key rotation support; public key in env. Files: src/auth/middleware.ts (done), src/auth/jwt.ts (created, needs unit tests). Open: session migration policy, mobile client compatibility. Next: update token validation in user.ts routes.
```

### 4.4 Parsing Requirements

Implementations MUST correctly handle:
- ISO 8601 timestamps with milliseconds: `2026-06-04T14:32:00.862Z`
- ISO 8601 timestamps with timezone offsets: `2026-06-04T14:32:00+05:30`
- Section placeholder values (`_Not set._`, `_None yet._`, `_No events yet._`) — treat as empty lists/strings
- Files without a `## Handoff Summary` section — treat `handoffSummary` as `undefined`
- Files where `prior_tool` or `prior_session` is YAML `null`

**Section heading rule:** Section bodies MUST NOT contain bare `##` headings. A `##` heading encountered inside a section body MUST be treated as the start of the next UCMP section, not as nested content. Adapters that need structured content within a section body MUST use `###` or lower-level headings only. Writers MUST NOT write `##` headings inside section bodies.

---

## 5. CONTEXT.md Specification

`CONTEXT.md` holds stable repository context — information that changes rarely but is valuable across all sessions. It is written once by `contextforge init` and maintained by humans.

### 5.1 Frontmatter

| Field | Type | Required | Description |
|---|---|---|---|
| `ucmp_version` | string | REQUIRED | e.g. `"0.1.0"` |
| `repo_id` | UUID v4 | REQUIRED | Stable, globally unique repository identifier. MUST match `config.json:repo_id`. |
| `repo_name` | string | REQUIRED | Human-readable name |
| `last_human_review` | ISO 8601 date | REQUIRED | When a human last reviewed and validated this file |
| `maintainer` | email | REQUIRED | Primary contact for this repo |
| `maintainer_team` | string | OPTIONAL | Team name |

### 5.2 Body Sections

`CONTEXT.md` SHOULD contain these sections (any order):

| Section | Content |
|---|---|
| `## Purpose` | What the repository does and why it exists |
| `## Architecture` | Key architectural decisions and system structure |
| `## Patterns` | Coding conventions, naming, required patterns |
| `## Critical Constraints` | Hard constraints every AI MUST respect (e.g., "never modify public API without a migration") |
| `## Owners` | Owners by area |
| `## Recent Decisions` | OPTIONAL — significant decisions from the past 30 days |

---

## 6. config.json Specification

`config.json` stores per-repository UCMP configuration. Implementations MUST validate against the JSON Schema in Appendix A.2.

Key fields:

| Field | Type | Description |
|---|---|---|
| `ucmp_version` | string | Protocol version |
| `repo_id` | UUID v4 | MUST match `CONTEXT.md:repo_id` |
| `daemon.debounce_ms` | integer | File-watch debounce (100–10000 ms) |
| `adapters` | object | Map of tool name → `{ enabled: boolean }` |
| `sync.mode` | `"git"` | Only `"git"` is defined in 0.1 |
| `privacy.redact_secrets` | boolean | Redact paths matching `exclude_paths` from File Touch records |
| `telemetry.opt_in` | boolean | MUST be `false` by default |

---

## 7. Tool Name Registry

UCMP 0.1 defines the following canonical tool names. Implementations MUST use these exact strings in `active_tool`, `prior_tool`, and Tool Trace `[tool]` fields.

| Name | Tool |
|---|---|
| `github-copilot` | GitHub Copilot (VS Code, JetBrains, Vim) |
| `claude-code` | Anthropic Claude Code CLI |
| `cursor` | Cursor IDE |
| `cline` | Cline VS Code extension |
| `continue` | Continue.dev VS Code / JetBrains extension |
| `jetbrains-ai` | JetBrains AI Assistant |
| `unknown` | Tool could not be identified |

Tool names are lowercase, hyphen-separated. New tool names MUST be registered via a pull request to the UCMP spec repository before production use. Tools that cannot determine their identity MUST use `unknown`.

---

## 8. Adapter Requirements

A UCMP adapter is a per-tool integration that enables a tool to participate in UCMP. Adapters have two paths: READ (required) and WRITE (recommended).

### 8.1 READ Path — Level 1 (REQUIRED)

A Level 1 adapter injects instructions into the tool's rules file (or equivalent system prompt path), causing the tool to:

1. At session start: read `.contextforge/CONTEXT.md` and `.contextforge/session.md`
2. Treat `## Next Intended Step` and `## Handoff Summary` as the primary resumption cues
3. Not modify UCMP files directly — only the daemon or CLI may write

Injection MUST use the standard UCMP marker block so it can be idempotently installed and uninstalled:

```markdown
<!-- contextforge:ucmp:start -->
<instructions here>
<!-- contextforge:ucmp:end -->
```

Installing twice MUST NOT produce two blocks. Uninstalling MUST fully remove the block and leave pre-existing content intact.

The following tool rules files are the RECOMMENDED injection targets:

| Tool | File |
|---|---|
| Claude Code | `CLAUDE.md` (repo root) |
| Cursor | `.cursorrules` |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Cline | `.clinerules` |
| Continue.dev | `~/.continue/config.json` (`systemMessage` field) |

### 8.2 WRITE Path — Level 2 (RECOMMENDED)

A Level 2 adapter also writes session state back:

1. **On tool switch (outgoing):** write `## Handoff Summary` and `## Next Intended Step`
2. **On significant event:** append to `## Tool Trace`
3. **On file save:** upsert into `## Files Touched`

All writes MUST be atomic: write to a `.tmp` file in the same directory, then `rename()`. This prevents corruption if the process is killed mid-write. Implementations SHOULD use a per-repository mutex to prevent concurrent writes from racing.

### 8.3 WRITE Path — Level 3 (OPTIONAL)

A Level 3 adapter adds real-time event hooks:

1. **PostToolUse hook** — fires after every AI tool call; posts event to the daemon socket
2. **Stop hook** — fires at session end; triggers handoff summary write

### 8.4 Conformance Summary

| Level | Name | READ | WRITE | Hooks |
|---|---|---|---|---|
| 1 | Reader | ✓ | — | — |
| 2 | Writer | ✓ | ✓ | — |
| 3 | Full | ✓ | ✓ | ✓ |

---

## 9. Session Lifecycle

### 9.1 Session Start

1. Detect the current tool's canonical name (§7)
2. Read `.contextforge/session.md` (if it exists) or scaffold a new one with `scaffoldSession()`
3. Call `switchTool(session, toolName)` — updates `active_tool`, sets `prior_tool`, appends a Tool Trace event
4. If `prior_tool` is not null, surface `## Handoff Summary` to the user
5. Write the updated session atomically

### 9.2 During Work

Adapters SHOULD append state as work proceeds:
- File saves → `## Files Touched` (upsert by path)
- Decisions → `## Decisions Made` (via `contextforge session decide "<text>"`)  
- Open questions → `## Open Threads` (via `contextforge session todo "<text>"`)

### 9.3 Session End / Tool Switch

Before the tool closes or the user switches tools:
1. Write `## Handoff Summary` (2–5 sentences)
2. Write `## Next Intended Step` (one sentence)
3. Update `last_updated` in frontmatter
4. Perform atomic write of the complete `session.md`

### 9.4 Cross-Device Sync

`session.md` is designed to be committed and pushed. Recommended workflow:

```bash
# Ending work on Device A
contextforge handoff "Finishing JWT refresh flow — tests passing"
git add .contextforge/session.md && git commit -m "contextforge: end session"
git push

# Starting on Device B
git pull
# Tool reads session.md automatically — full context restored
```

The `session_id` is preserved across devices. Only one session is active per repository at a time; the last writer wins.

### 9.5 Conflict Resolution

Concurrent writes to `session.md` can occur when two devices push simultaneously (e.g., an auto-commit on Device A lands just as the user pushes from Device B). UCMP 0.1 uses **last-writer-wins** for frontmatter combined with **union-append** for section bodies.

#### Detection

A conflict exists when:
- `git pull` produces a merge conflict marker (`<<<<<<<`) in `session.md`, OR
- A tool reads `session.md` and encounters conflict markers before the YAML frontmatter ends

#### Resolution Algorithm

Implementations MUST resolve conflicts as follows:

1. **Identify base, local, and remote versions** from git's three-way merge output.
2. **Frontmatter (last-writer-wins):** Compare `last_updated` timestamps. The version with the later timestamp wins all frontmatter fields.
3. **Section bodies (union-append):**
   - `## Decisions Made` — append all unique lines from both versions (deduplicated by exact line text)
   - `## Files Touched` — upsert by path; keep the entry with the later timestamp when duplicates exist
   - `## Open Threads` — append all unique lines from both versions
   - `## Tool Trace` — merge chronologically by timestamp; deduplicate exact entries; enforce the 50-entry cap by discarding oldest entries
   - `## Handoff Summary`, `## Next Intended Step`, `## Intent` — take the content from the `last_updated` winner
4. **Write the resolved file atomically** using the tmp+rename pattern defined in §4.
5. **Log the resolution** as a Tool Trace event: `[tool] conflict-resolved base=<sha> local=<timestamp> remote=<timestamp>`

#### Fallback

If an implementation cannot perform the full algorithm, it MUST:
1. Preserve all content from both versions in the section bodies (no data loss)
2. Prepend a warning line immediately after the closing `---` of the frontmatter:
   ```
   <!-- UCMP:conflict-resolved:<ISO-timestamp> — manual review recommended -->
   ```
3. Use the later `last_updated` value for all frontmatter fields

---

## 10. Security Considerations

- `session.md` and `CONTEXT.md` MAY contain sensitive information (file paths, internal architecture decisions, personally identifiable email addresses). Treat them with the same care as source code.
- `.contextforge/personal/` MUST be gitignored to prevent accidental commit of personal overlays.
- The `privacy.exclude_paths` list in `config.json` MUST be respected by all adapters. File paths matching any pattern in `exclude_paths` MUST NOT appear in `## Files Touched` or Tool Trace entries.
- `telemetry.opt_in` MUST default to `false`. Tools MUST NOT send telemetry data unless the user has explicitly opted in.
- Tool Trace is hard-capped at 50 entries. Implementations MUST enforce this cap to bound file growth.
- `session_id` values are random UUID v4 and carry no PII themselves; however, the associated content may.

---

## Appendix A: JSON Schemas

### A.1 Session Frontmatter

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://ucmp.dev/schema/0.1/session-frontmatter",
  "title": "UCMP 0.1 Session Frontmatter",
  "type": "object",
  "required": [
    "ucmp_version", "session_id", "started", "last_updated",
    "active_tool", "prior_tool", "prior_session",
    "device", "user", "branch", "commit_at_start"
  ],
  "additionalProperties": false,
  "properties": {
    "ucmp_version": { "type": "string", "pattern": "^\\d+\\.\\d+\\.\\d+$" },
    "session_id":   { "type": "string", "format": "uuid" },
    "started":      { "type": "string", "format": "date-time" },
    "last_updated": { "type": "string", "format": "date-time" },
    "active_tool":  { "$ref": "#/$defs/ToolName" },
    "prior_tool":   { "oneOf": [{ "$ref": "#/$defs/ToolName" }, { "type": "null" }] },
    "prior_session":{ "oneOf": [{ "type": "string", "format": "uuid" }, { "type": "null" }] },
    "device":       { "type": "string", "minLength": 1 },
    "user":         { "type": "string" },
    "branch":       { "type": "string", "minLength": 1 },
    "commit_at_start": { "type": "string" }
  },
  "$defs": {
    "ToolName": {
      "type": "string",
      "enum": ["github-copilot", "claude-code", "cursor", "cline", "continue", "jetbrains-ai", "unknown"]
    }
  }
}
```

### A.2 config.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://ucmp.dev/schema/0.1/config",
  "title": "UCMP 0.1 config.json",
  "type": "object",
  "required": ["ucmp_version", "repo_id", "daemon", "adapters", "sync", "privacy", "telemetry"],
  "additionalProperties": false,
  "properties": {
    "ucmp_version": { "type": "string" },
    "repo_id":      { "type": "string", "format": "uuid" },
    "daemon": {
      "type": "object",
      "required": ["debounce_ms", "session_truncate_days", "handoff_summary"],
      "properties": {
        "debounce_ms":          { "type": "integer", "minimum": 100, "maximum": 10000 },
        "session_truncate_days":{ "type": "integer", "minimum": 1, "maximum": 30 },
        "handoff_summary":      { "type": "boolean" }
      }
    },
    "adapters": {
      "type": "object",
      "additionalProperties": {
        "type": "object",
        "required": ["enabled"],
        "properties": {
          "enabled":     { "type": "boolean" },
          "config_path": { "type": "string" }
        }
      }
    },
    "sync": {
      "type": "object",
      "required": ["mode", "auto_commit", "prompt_on_idle"],
      "properties": {
        "mode":           { "type": "string", "enum": ["git"] },
        "auto_commit":    { "type": "boolean" },
        "prompt_on_idle": { "type": "boolean" }
      }
    },
    "privacy": {
      "type": "object",
      "required": ["redact_secrets", "exclude_paths"],
      "properties": {
        "redact_secrets": { "type": "boolean" },
        "exclude_paths":  { "type": "array", "items": { "type": "string" } }
      }
    },
    "telemetry": {
      "type": "object",
      "required": ["opt_in"],
      "properties": {
        "opt_in":   { "type": "boolean" },
        "endpoint": { "type": "string", "format": "uri" }
      }
    }
  }
}
```

---

## Appendix B: UCMP vs. MCP

UCMP and Anthropic's Model Context Protocol (MCP) are complementary — they operate at different layers of the AI tool stack.

| Concern | UCMP | MCP |
|---|---|---|
| Layer | Session state (between tool sessions) | Tool access (within a session) |
| Transport | File system (git) | HTTP / stdio |
| Persistence | Durable — committed to git | Ephemeral — per session |
| Primary consumer | The *next* AI tool that opens the repo | The *current* AI tool's tool-use loop |
| Format | Human-readable Markdown + YAML | JSON-RPC |
| Standard body | UCMP Project (this document) | Anthropic |

A tool can implement both: MCP gives it access to real-time tools during a session; UCMP gives it memory across sessions. ContextForge implements UCMP and is compatible with MCP servers as data sources.

---

## Appendix C: Changelog

### 0.1.0 — 2026-06-04
- Initial draft specification
- Defines `session.md`, `CONTEXT.md`, and `config.json` formats with full field schemas
- Defines 7 canonical tool names in the Tool Name Registry
- Defines Level 1 / 2 / 3 adapter conformance model
- Mandates atomic write (tmp + rename) for all WRITE-path adapters
- Mandates per-repository mutex for concurrent write protection
- Specifies cross-device sync workflow via git
- JSON schemas provided for session frontmatter and config.json

---

*UCMP is an open specification licensed under MIT. Third-party tool integrations, conformance implementations, and spec feedback are welcome at https://github.com/contextforge/contextforge.*
