/**
 * ToolDetector: polls the process list every 30s to infer which AI tool is active.
 * Emits tool-switch events when active_tool changes.
 */
import type { ToolName } from '@contextforge/parser';
import { appendTrace, switchTool } from '@contextforge/parser';
import { readSession, writeSession } from './store.js';

// Process name → ToolName mapping (macOS / Linux)
const PROCESS_SIGNATURES: Array<{ patterns: RegExp[]; tool: ToolName }> = [
  { patterns: [/claude/i, /contextforge.*claude/i], tool: 'claude-code' },
  { patterns: [/cursor/i], tool: 'cursor' },
  { patterns: [/cline/i], tool: 'cline' },
  { patterns: [/continue/i], tool: 'continue' },
];

async function detectActiveTool(): Promise<ToolName> {
  try {
    const { default: psList } = await import('ps-list');
    const processes = await psList();
    for (const proc of processes) {
      const cmd = (proc.cmd ?? proc.name ?? '').toLowerCase();
      for (const sig of PROCESS_SIGNATURES) {
        if (sig.patterns.some((p) => p.test(cmd))) {
          return sig.tool;
        }
      }
    }
  } catch {
    // ps-list unavailable — fail open
  }
  return 'unknown';
}

export class ToolDetector {
  private interval: NodeJS.Timeout | null = null;
  private currentTool: ToolName = 'unknown';

  constructor(
    private readonly repoPath: string,
    private readonly pollMs: number = 30_000
  ) {}

  start(): void {
    this.interval = setInterval(() => void this.poll(), this.pollMs);
    void this.poll();
  }

  stop(): void {
    if (this.interval) clearInterval(this.interval);
  }

  private async poll(): Promise<void> {
    const detected = await detectActiveTool();
    if (detected !== 'unknown' && detected !== this.currentTool) {
      await this.onToolSwitch(detected);
    }
  }

  private async onToolSwitch(newTool: ToolName): Promise<void> {
    this.currentTool = newTool;
    let session = readSession(this.repoPath);
    session = switchTool(session, newTool);
    await writeSession(this.repoPath, session);
  }
}

export { appendTrace };
