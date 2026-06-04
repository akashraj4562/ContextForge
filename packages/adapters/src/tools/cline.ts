/**
 * Cline adapter (TASK-204).
 * READ path: appends marker block to .clinerules in the repo root.
 */
import fs from 'node:fs';
import path from 'node:path';
import { type InstallResult, type ToolAdapter, upsertBlock, removeBlock, hasBlock } from '../base.js';

const CLINERULES_BLOCK = `## ContextForge Memory (UCMP 0.1)

At the start of every task, read \`.contextforge/CONTEXT.md\` and \`.contextforge/session.md\` if they exist.

- \`CONTEXT.md\` — stable repo context: purpose, architecture, patterns, constraints, owners.
- \`session.md\` — live session state: Intent, Files Touched, Decisions Made, Open Threads, Next Intended Step, Handoff Summary.

The \`## Handoff Summary\` section contains context carried over from a prior AI tool session. Start from there.

When you make a decision, run: \`contextforge session decide "<rationale>"\`
When you have an open thread, run: \`contextforge session todo "<thread>"\`

Schema: https://ucmp.dev/spec/0.1`;

export class ClineAdapter implements ToolAdapter {
  readonly name = 'cline';

  async install(repoPath: string): Promise<InstallResult> {
    const clinerPath = path.join(repoPath, '.clinerules');
    const existing = fs.existsSync(clinerPath) ? fs.readFileSync(clinerPath, 'utf8') : '';
    fs.writeFileSync(clinerPath, upsertBlock(existing, CLINERULES_BLOCK), 'utf8');
    return {
      ok: true,
      message: 'Cline adapter installed. Cline will read .contextforge/ on next task.',
      filesModified: [clinerPath],
    };
  }

  async uninstall(repoPath: string): Promise<void> {
    const clinerPath = path.join(repoPath, '.clinerules');
    if (!fs.existsSync(clinerPath)) return;
    const content = fs.readFileSync(clinerPath, 'utf8');
    if (!hasBlock(content)) return;
    const cleaned = removeBlock(content);
    if (cleaned.trim()) {
      fs.writeFileSync(clinerPath, cleaned, 'utf8');
    } else {
      fs.unlinkSync(clinerPath);
    }
  }

  async isInstalled(repoPath: string): Promise<boolean> {
    const p = path.join(repoPath, '.clinerules');
    if (!fs.existsSync(p)) return false;
    return hasBlock(fs.readFileSync(p, 'utf8'));
  }

  async health(): Promise<{ ok: boolean; lastEventAt: null; eventCount24h: number; errors: string[] }> {
    return { ok: true, lastEventAt: null, eventCount24h: 0, errors: [] };
  }
}
