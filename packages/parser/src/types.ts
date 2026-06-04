import { z } from 'zod';

export const UCMP_VERSION = '0.1.0';

export const ToolNameSchema = z.enum([
  'github-copilot',
  'claude-code',
  'cursor',
  'cline',
  'continue',
  'jetbrains-ai',
  'unknown',
]);
export type ToolName = z.infer<typeof ToolNameSchema>;

// ─── CONTEXT.md front-matter ────────────────────────────────────────────────

export const ContextFrontmatterSchema = z.object({
  ucmp_version: z.string(),
  repo_id: z.string().uuid(),
  repo_name: z.string(),
  last_human_review: z.string(),
  maintainer: z.string().email(),
  maintainer_team: z.string().optional(),
});
export type ContextFrontmatter = z.infer<typeof ContextFrontmatterSchema>;

export interface ContextDoc {
  frontmatter: ContextFrontmatter;
  purpose: string;
  architecture: string;
  patterns: string;
  criticalConstraints: string;
  owners: string;
  recentDecisions?: string | undefined;
  raw: string;
}

// ─── session.md front-matter ────────────────────────────────────────────────

export const SessionFrontmatterSchema = z.object({
  ucmp_version: z.string(),
  session_id: z.string().uuid(),
  started: z.string(),
  last_updated: z.string(),
  active_tool: ToolNameSchema,
  prior_tool: ToolNameSchema.nullable(),
  prior_session: z.string().uuid().nullable(),
  device: z.string(),
  user: z.string(),
  branch: z.string(),
  commit_at_start: z.string(),
});
export type SessionFrontmatter = z.infer<typeof SessionFrontmatterSchema>;

export interface FileTouched {
  path: string;
  action: 'edited' | 'created' | 'deleted' | 'renamed';
  at: string;
}

export interface Decision {
  at: string;
  text: string;
}

export interface OpenThread {
  text: string;
  resolvedAt?: string;
}

export interface ToolTraceEvent {
  at: string;
  tool: ToolName | 'user';
  event: string;
}

export interface SessionDoc {
  frontmatter: SessionFrontmatter;
  intent: string;
  filesTouched: FileTouched[];
  decisionsMade: Decision[];
  openThreads: OpenThread[];
  nextIntendedStep: string;
  handoffSummary?: string | undefined;
  toolTrace: ToolTraceEvent[];
  raw: string;
}

// ─── config.json ────────────────────────────────────────────────────────────

export const ConfigSchema = z.object({
  ucmp_version: z.string(),
  repo_id: z.string().uuid(),
  daemon: z.object({
    debounce_ms: z.number().int().min(100).max(10000).default(2000),
    session_truncate_days: z.number().int().min(1).max(30).default(5),
    handoff_summary: z.boolean().default(true),
  }),
  adapters: z.record(
    z.string(),
    z.object({
      enabled: z.boolean(),
      config_path: z.string().optional(),
    })
  ),
  sync: z.object({
    mode: z.enum(['git']),
    auto_commit: z.boolean().default(false),
    prompt_on_idle: z.boolean().default(true),
  }),
  privacy: z.object({
    redact_secrets: z.boolean().default(true),
    exclude_paths: z.array(z.string()).default(['secrets/', '.env*']),
  }),
  telemetry: z.object({
    opt_in: z.boolean().default(false),
    endpoint: z.string().url().optional(),
  }),
});
export type Config = z.infer<typeof ConfigSchema>;
