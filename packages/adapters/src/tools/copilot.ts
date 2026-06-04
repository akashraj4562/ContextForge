/**
 * GitHub Copilot adapter (TASK-301 prerequisite).
 * READ path: appends marker block to .github/copilot-instructions.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { type InstallResult, type ToolAdapter, upsertBlock, removeBlock, hasBlock } from '../base.js';

const COPILOT_BLOCK = `## ContextForge Memory (UCMP 0.1)

Before generating code or chat responses, check if \`.contextforge/CONTEXT.md\` and \`.contextforge/session.md\` exist in the workspace root.

If they exist:
- \`CONTEXT.md\` — read for stable repo context: purpose, architecture, patterns, constraints, owners.
- \`session.md\` — read for live session state: Intent, Files Touched, Decisions Made, Open Threads, Next Intended Step.
- The \`## Handoff Summary\` section summarizes the previous AI tool session. Use it to resume context.

Schema: https://ucmp.dev/spec/0.1`;

export class CopilotAdapter implements ToolAdapter {
  readonly name = 'github-copilot';

  async install(repoPath: string): Promise<InstallResult> {
    const githubDir = path.join(repoPath, '.github');
    if (!fs.existsSync(githubDir)) fs.mkdirSync(githubDir, { recursive: true });

    const instructionsPath = path.join(githubDir, 'copilot-instructions.md');
    const existing = fs.existsSync(instructionsPath)
      ? fs.readFileSync(instructionsPath, 'utf8')
      : '';
    fs.writeFileSync(instructionsPath, upsertBlock(existing, COPILOT_BLOCK), 'utf8');

    return {
      ok: true,
      message: 'Copilot adapter installed. New Copilot Chat sessions will read .contextforge/.',
      filesModified: [instructionsPath],
    };
  }

  async uninstall(repoPath: string): Promise<void> {
    const p = path.join(repoPath, '.github', 'copilot-instructions.md');
    if (!fs.existsSync(p)) return;
    const content = fs.readFileSync(p, 'utf8');
    if (hasBlock(content)) {
      const cleaned = removeBlock(content);
      if (cleaned.trim()) {
        fs.writeFileSync(p, cleaned, 'utf8');
      } else {
        fs.unlinkSync(p);
      }
    }
  }

  async isInstalled(repoPath: string): Promise<boolean> {
    const p = path.join(repoPath, '.github', 'copilot-instructions.md');
    if (!fs.existsSync(p)) return false;
    return hasBlock(fs.readFileSync(p, 'utf8'));
  }

  async health(): Promise<{ ok: boolean; lastEventAt: null; eventCount24h: number; errors: string[] }> {
    return { ok: true, lastEventAt: null, eventCount24h: 0, errors: [] };
  }
}
