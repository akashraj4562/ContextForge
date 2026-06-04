/**
 * Continue.dev adapter (TASK-205).
 * READ path: patches the systemMessage field in ~/.continue/config.json so that
 * Continue.dev instructs its LLM to read .contextforge/ at conversation start.
 *
 * The configPath constructor param is exposed for testing — production always
 * uses the default ~/.continue/config.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { type InstallResult, type ToolAdapter, upsertBlock, removeBlock, hasBlock } from '../base.js';

const CONTINUE_BLOCK = `## ContextForge Memory (UCMP 0.1)

At the start of every conversation, read \`.contextforge/CONTEXT.md\` and \`.contextforge/session.md\` if they exist in the current repo.

- \`CONTEXT.md\` — stable repo context: purpose, architecture, patterns, constraints, owners.
- \`session.md\` — live session state: Intent, Files Touched, Decisions Made, Open Threads, Next Intended Step, Handoff Summary.

The \`## Handoff Summary\` section contains context from a prior AI tool session. Start from there.

Schema: https://ucmp.dev/spec/0.1`;

const DEFAULT_CONFIG_PATH = path.join(os.homedir(), '.continue', 'config.json');

type ContinueConfig = Record<string, unknown>;

export class ContinueAdapter implements ToolAdapter {
  readonly name = 'continue';
  private readonly configPath: string;

  constructor(configPath?: string) {
    this.configPath = configPath ?? DEFAULT_CONFIG_PATH;
  }

  private readConfig(): ContinueConfig {
    if (!fs.existsSync(this.configPath)) return {};
    try {
      return JSON.parse(fs.readFileSync(this.configPath, 'utf8')) as ContinueConfig;
    } catch {
      return {};
    }
  }

  private writeConfig(config: ContinueConfig): void {
    const dir = path.dirname(this.configPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(this.configPath, JSON.stringify(config, null, 2), 'utf8');
  }

  async install(_repoPath: string): Promise<InstallResult> {
    const config = this.readConfig();
    const existing = typeof config['systemMessage'] === 'string' ? config['systemMessage'] : '';
    config['systemMessage'] = upsertBlock(existing, CONTINUE_BLOCK);
    this.writeConfig(config);
    return {
      ok: true,
      message: 'Continue.dev adapter installed. Restart VS Code to activate.',
      filesModified: [this.configPath],
    };
  }

  async uninstall(_repoPath: string): Promise<void> {
    if (!fs.existsSync(this.configPath)) return;
    const config = this.readConfig();
    const existing = typeof config['systemMessage'] === 'string' ? config['systemMessage'] : '';
    if (!hasBlock(existing)) return;
    const cleaned = removeBlock(existing);
    if (cleaned.trim()) {
      config['systemMessage'] = cleaned;
    } else {
      delete config['systemMessage'];
    }
    this.writeConfig(config);
  }

  async isInstalled(_repoPath: string): Promise<boolean> {
    if (!fs.existsSync(this.configPath)) return false;
    const config = this.readConfig();
    return typeof config['systemMessage'] === 'string' && hasBlock(config['systemMessage']);
  }

  async health(): Promise<{ ok: boolean; lastEventAt: null; eventCount24h: number; errors: string[] }> {
    return { ok: true, lastEventAt: null, eventCount24h: 0, errors: [] };
  }
}
