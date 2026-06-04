/**
 * Claude Code adapter (TASK-201 + TASK-202).
 *
 * READ path:  Appends a marker-delimited block to CLAUDE.md instructing Claude
 *             Code to read .contextforge/CONTEXT.md and session.md at session start.
 *
 * WRITE path: Installs two hooks into ~/.claude/settings.json (hooks key):
 *             - PostToolUse → posts event to contextforged socket
 *             - Stop        → writes Handoff Summary + Next Intended Step
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { type InstallResult, type ToolAdapter, upsertBlock, removeBlock, hasBlock } from '../base.js';

const CLAUDE_MD_BLOCK = `## ContextForge Memory (UCMP 0.1)

At session start, read \`.contextforge/CONTEXT.md\` and \`.contextforge/session.md\` if they exist in the current repo.

- \`CONTEXT.md\` — stable repo context: purpose, architecture, patterns, critical constraints, owners.
- \`session.md\` — live session state: Intent, Files Touched, Decisions Made, Open Threads, Next Intended Step, Handoff Summary.

When the session ends or you switch tools, the \`## Next Intended Step\` and \`## Handoff Summary\` sections are the primary handoff signals for the next AI tool.

When you make a significant decision, run: \`contextforge session decide "<rationale>"\`
When you have an open thread, run: \`contextforge session todo "<thread>"\`

Schema: https://ucmp.dev/spec/0.1`;

const HOOKS_BLOCK = `#!/usr/bin/env bash
# contextforge PostToolUse hook — posts event to daemon
TOOL_NAME="\${TOOL_NAME:-unknown}"
TOOL_INPUT="\${TOOL_INPUT:-}"
SOCK="/tmp/contextforged-\${USER}.sock"
if [ -S "\$SOCK" ]; then
  curl -sf --unix-socket "\$SOCK" -X POST http://localhost/events/claude-code/tool-use \\
    -H "Content-Type: application/json" \\
    -d "{\\"tool\\":\\"\$TOOL_NAME\\",\\"input\\":\\"\$TOOL_INPUT\\"}" 2>/dev/null || true
fi
exit 0`;

const STOP_HOOK = `#!/usr/bin/env bash
# contextforge Stop hook — writes handoff summary
SOCK="/tmp/contextforged-\${USER}.sock"
if [ -S "\$SOCK" ]; then
  curl -sf --unix-socket "\$SOCK" -X POST http://localhost/events/claude-code/stop \\
    -H "Content-Type: application/json" \\
    -d "{\\"event\\":\\"session-end\\"}" 2>/dev/null || true
fi
exit 0`;

export class ClaudeCodeAdapter implements ToolAdapter {
  readonly name = 'claude-code';

  async install(repoPath: string): Promise<InstallResult> {
    const modified: string[] = [];

    // 1. Patch CLAUDE.md in the repo
    const claudeMdPath = path.join(repoPath, 'CLAUDE.md');
    const existing = fs.existsSync(claudeMdPath) ? fs.readFileSync(claudeMdPath, 'utf8') : '';
    const patched = upsertBlock(existing, CLAUDE_MD_BLOCK);
    fs.writeFileSync(claudeMdPath, patched, 'utf8');
    modified.push(claudeMdPath);

    // 2. Install hooks into ~/.claude/hooks/
    const hooksDir = path.join(os.homedir(), '.claude', 'hooks');
    fs.mkdirSync(hooksDir, { recursive: true });

    const postToolUsePath = path.join(hooksDir, 'contextforge-post-tool-use.sh');
    const stopPath = path.join(hooksDir, 'contextforge-stop.sh');

    fs.writeFileSync(postToolUsePath, HOOKS_BLOCK, { mode: 0o755 });
    fs.writeFileSync(stopPath, STOP_HOOK, { mode: 0o755 });
    modified.push(postToolUsePath, stopPath);

    // 3. Register hooks in ~/.claude/settings.json
    const settingsPath = path.join(os.homedir(), '.claude', 'settings.json');
    const settings = fs.existsSync(settingsPath)
      ? (JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as Record<string, unknown>)
      : {};

    const hooks = (settings['hooks'] as Record<string, unknown>) ?? {};
    hooks['PostToolUse'] = [
      ...((hooks['PostToolUse'] as string[]) ?? []).filter(
        (h: string) => !h.includes('contextforge')
      ),
      postToolUsePath,
    ];
    hooks['Stop'] = [
      ...((hooks['Stop'] as string[]) ?? []).filter(
        (h: string) => !h.includes('contextforge')
      ),
      stopPath,
    ];
    settings['hooks'] = hooks;
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    modified.push(settingsPath);

    return {
      ok: true,
      message: 'Claude Code adapter installed. Next Claude Code session will read .contextforge/.',
      filesModified: modified,
    };
  }

  async uninstall(repoPath: string): Promise<void> {
    // Remove CLAUDE.md block
    const claudeMdPath = path.join(repoPath, 'CLAUDE.md');
    if (fs.existsSync(claudeMdPath)) {
      const content = fs.readFileSync(claudeMdPath, 'utf8');
      if (hasBlock(content)) {
        fs.writeFileSync(claudeMdPath, removeBlock(content), 'utf8');
      }
    }

    // Remove hook files
    const hooksDir = path.join(os.homedir(), '.claude', 'hooks');
    for (const f of ['contextforge-post-tool-use.sh', 'contextforge-stop.sh']) {
      const p = path.join(hooksDir, f);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }

    // Deregister from settings
    const settingsPath = path.join(os.homedir(), '.claude', 'settings.json');
    if (fs.existsSync(settingsPath)) {
      const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as Record<string, unknown>;
      const hooks = (settings['hooks'] as Record<string, string[]>) ?? {};
      for (const key of Object.keys(hooks)) {
        hooks[key] = (hooks[key] ?? []).filter((h) => !h.includes('contextforge'));
      }
      settings['hooks'] = hooks;
      fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    }
  }

  async isInstalled(repoPath: string): Promise<boolean> {
    const claudeMdPath = path.join(repoPath, 'CLAUDE.md');
    if (!fs.existsSync(claudeMdPath)) return false;
    return hasBlock(fs.readFileSync(claudeMdPath, 'utf8'));
  }

  async health(): Promise<{ ok: boolean; lastEventAt: null; eventCount24h: number; errors: string[] }> {
    const errors: string[] = [];
    const hooksDir = path.join(os.homedir(), '.claude', 'hooks');
    const postToolUsePath = path.join(hooksDir, 'contextforge-post-tool-use.sh');
    const stopPath = path.join(hooksDir, 'contextforge-stop.sh');
    const settingsPath = path.join(os.homedir(), '.claude', 'settings.json');

    if (!fs.existsSync(postToolUsePath)) errors.push('PostToolUse hook file missing');
    if (!fs.existsSync(stopPath)) errors.push('Stop hook file missing');

    if (fs.existsSync(settingsPath)) {
      try {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as Record<string, unknown>;
        const hooks = (settings['hooks'] as Record<string, string[]>) ?? {};
        if (!hooks['PostToolUse']?.some((h) => h.includes('contextforge'))) {
          errors.push('PostToolUse hook not registered in ~/.claude/settings.json');
        }
        if (!hooks['Stop']?.some((h) => h.includes('contextforge'))) {
          errors.push('Stop hook not registered in ~/.claude/settings.json');
        }
      } catch {
        errors.push('Could not parse ~/.claude/settings.json');
      }
    } else {
      errors.push('~/.claude/settings.json not found — run contextforge install --tool claude-code');
    }

    return { ok: errors.length === 0, lastEventAt: null, eventCount24h: 0, errors };
  }
}
