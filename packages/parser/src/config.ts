import { ConfigSchema } from './types.js';
import type { Config } from './types.js';

export function parseConfig(raw: string): Config {
  return ConfigSchema.parse(JSON.parse(raw));
}

export function serializeConfig(config: Config): string {
  return JSON.stringify(config, null, 2);
}

export function defaultConfig(repoId: string): Config {
  return {
    ucmp_version: '0.1.0',
    repo_id: repoId,
    daemon: {
      debounce_ms: 2000,
      session_truncate_days: 5,
      handoff_summary: true,
    },
    adapters: {
      'claude-code': { enabled: true },
      'github-copilot': { enabled: true },
      cursor: { enabled: true },
      cline: { enabled: true },
      continue: { enabled: true },
    },
    sync: {
      mode: 'git',
      auto_commit: false,
      prompt_on_idle: true,
    },
    privacy: {
      redact_secrets: true,
      exclude_paths: ['secrets/', '.env*', '*.pem', '*.key'],
    },
    telemetry: {
      opt_in: false,
    },
  };
}
