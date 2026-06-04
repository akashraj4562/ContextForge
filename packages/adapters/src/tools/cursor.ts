/**
 * Cursor adapter (TASK-203).
 * READ path: appends marker block to .cursorrules.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { type InstallResult, type ToolAdapter, upsertBlock, removeBlock, hasBlock } from '../base.js';

const CURSORRULES_BLOCK = `## ContextForge Memory (UCMP 0.1)

At chat session start, read \`.contextforge/CONTEXT.md\` and \`.contextforge/session.md\`.

- \`CONTEXT.md\` — stable repo context: purpose, architecture, patterns, constraints, owners.
- \`session.md\` — live session: Intent, Files Touched, Decisions Made, Open Threads, Next Intended Step, Handoff Summary.

The \`## Handoff Summary\` section contains context from the last AI tool session. Start from there.

Schema: https://ucmp.dev/spec/0.1`;

const CURSOR_MCP_ENTRY = {
  name: 'contextforge',
  command: 'contextforge',
  args: ['mcp'],
  env: {},
};

export class CursorAdapter implements ToolAdapter {
  readonly name = 'cursor';

  async install(repoPath: string): Promise<InstallResult> {
    const modified: string[] = [];

    // 1. Patch .cursorrules
    const cursorRulesPath = path.join(repoPath, '.cursorrules');
    const existing = fs.existsSync(cursorRulesPath)
      ? fs.readFileSync(cursorRulesPath, 'utf8')
      : '';
    fs.writeFileSync(cursorRulesPath, upsertBlock(existing, CURSORRULES_BLOCK), 'utf8');
    modified.push(cursorRulesPath);

    // 2. Register MCP server in ~/.cursor/mcp.json
    const mcpPath = path.join(os.homedir(), '.cursor', 'mcp.json');
    const mcpDir = path.dirname(mcpPath);
    if (!fs.existsSync(mcpDir)) fs.mkdirSync(mcpDir, { recursive: true });

    const mcpConfig = fs.existsSync(mcpPath)
      ? (JSON.parse(fs.readFileSync(mcpPath, 'utf8')) as Record<string, unknown>)
      : {};

    const servers = (mcpConfig['mcpServers'] as Record<string, unknown>[]) ?? [];
    const filtered = servers.filter(
      (s) => (s as Record<string, string>)['name'] !== 'contextforge'
    );
    filtered.push(CURSOR_MCP_ENTRY as unknown as Record<string, unknown>);
    mcpConfig['mcpServers'] = filtered;
    fs.writeFileSync(mcpPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
    modified.push(mcpPath);

    return {
      ok: true,
      message: 'Cursor adapter installed. Restart Cursor to activate.',
      filesModified: modified,
    };
  }

  async uninstall(repoPath: string): Promise<void> {
    const cursorRulesPath = path.join(repoPath, '.cursorrules');
    if (fs.existsSync(cursorRulesPath)) {
      const content = fs.readFileSync(cursorRulesPath, 'utf8');
      if (hasBlock(content)) {
        const cleaned = removeBlock(content);
        if (cleaned.trim()) {
          fs.writeFileSync(cursorRulesPath, cleaned, 'utf8');
        } else {
          fs.unlinkSync(cursorRulesPath);
        }
      }
    }

    const mcpPath = path.join(os.homedir(), '.cursor', 'mcp.json');
    if (fs.existsSync(mcpPath)) {
      const mcpConfig = JSON.parse(fs.readFileSync(mcpPath, 'utf8')) as Record<string, unknown>;
      const servers = (mcpConfig['mcpServers'] as Record<string, unknown>[]) ?? [];
      mcpConfig['mcpServers'] = servers.filter(
        (s) => (s as Record<string, string>)['name'] !== 'contextforge'
      );
      fs.writeFileSync(mcpPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
    }
  }

  async isInstalled(repoPath: string): Promise<boolean> {
    const p = path.join(repoPath, '.cursorrules');
    if (!fs.existsSync(p)) return false;
    return hasBlock(fs.readFileSync(p, 'utf8'));
  }

  async health(): Promise<{ ok: boolean; lastEventAt: null; eventCount24h: number; errors: string[] }> {
    return { ok: true, lastEventAt: null, eventCount24h: 0, errors: [] };
  }
}
