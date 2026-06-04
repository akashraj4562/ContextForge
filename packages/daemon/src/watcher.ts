/**
 * FSWatcher: chokidar-based file system event collector with 2s debounce.
 * Converts raw FS events into session.md updates via the store.
 */
import chokidar, { type FSWatcher as ChokidarFSWatcher } from 'chokidar';
import path from 'node:path';
import {
  appendFileTouched,
  type FileTouched,
  type SessionDoc,
} from '@contextforge/parser';
import { readSession, writeSession } from './store.js';

const IGNORED = [
  '**/node_modules/**',
  '**/.git/**',
  '**/.contextforge/**',
  '**/dist/**',
  '**/*.tsbuildinfo',
  '**/__pycache__/**',
];

type FSAction = 'edited' | 'created' | 'deleted';

interface PendingEvent {
  path: string;
  action: FSAction;
  at: string;
}

export class FSWatcher {
  private watcher: ChokidarFSWatcher | null = null;
  private pending: Map<string, PendingEvent> = new Map();
  private timer: NodeJS.Timeout | null = null;
  private readonly debounceMs: number;

  constructor(
    private readonly repoPath: string,
    opts: { debounceMs?: number } = {}
  ) {
    this.debounceMs = opts.debounceMs ?? 2000;
  }

  start(): void {
    this.watcher = chokidar.watch(this.repoPath, {
      ignored: IGNORED,
      ignoreInitial: true,
      persistent: true,
      awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 100 },
    });

    this.watcher
      .on('add', (p: string) => this.queue(p, 'created'))
      .on('change', (p: string) => this.queue(p, 'edited'))
      .on('unlink', (p: string) => this.queue(p, 'deleted'));
  }

  stop(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    if (this.watcher) return this.watcher.close();
    return Promise.resolve();
  }

  private queue(absPath: string, action: FSAction): void {
    const rel = path.relative(this.repoPath, absPath);
    this.pending.set(rel, { path: rel, action, at: new Date().toISOString() });

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.debounceMs);
  }

  private async flush(): Promise<void> {
    const events = [...this.pending.values()];
    this.pending.clear();
    this.timer = null;

    if (events.length === 0) return;

    let session: SessionDoc = readSession(this.repoPath);
    for (const ev of events) {
      const file: FileTouched = { path: ev.path, action: ev.action, at: ev.at };
      session = appendFileTouched(session, file);
    }
    await writeSession(this.repoPath, session);
  }
}
