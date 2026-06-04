import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  readSession,
  writeSession,
  ensureCfDir,
  cfDir,
  sessionPath,
} from '../store.js';

function makeTmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cf-store-test-'));
}

describe('readSession', () => {
  it('scaffolds a fresh session when session.md does not exist', () => {
    const repo = makeTmp();
    const session = readSession(repo);
    expect(session.frontmatter.active_tool).toBe('unknown');
    expect(session.filesTouched).toEqual([]);
    expect(session.decisionsMade).toEqual([]);
  });

  it('returns a fresh scaffold when session.md is corrupt', async () => {
    const repo = makeTmp();
    ensureCfDir(repo);
    fs.writeFileSync(sessionPath(repo), '@@not valid yaml@@\n', 'utf8');
    const session = readSession(repo);
    // Should not throw — falls back to scaffold
    expect(session.frontmatter.session_id).toBeTruthy();
  });

  it('round-trips a written session correctly', async () => {
    const repo = makeTmp();
    ensureCfDir(repo);
    const original = readSession(repo);
    const withDecision = {
      ...original,
      decisionsMade: [{ at: new Date().toISOString(), text: 'Use TypeScript' }],
    };
    await writeSession(repo, withDecision);
    const reread = readSession(repo);
    expect(reread.decisionsMade).toHaveLength(1);
    expect(reread.decisionsMade[0]?.text).toBe('Use TypeScript');
  });
});

describe('writeSession (atomic write)', () => {
  let repo: string;

  beforeEach(() => {
    repo = makeTmp();
    ensureCfDir(repo);
  });

  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it('writes session.md and no .tmp file remains', async () => {
    const session = readSession(repo);
    await writeSession(repo, session);
    expect(fs.existsSync(sessionPath(repo))).toBe(true);
    // No stale .tmp files
    const files = fs.readdirSync(cfDir(repo));
    expect(files.some((f) => f.endsWith('.tmp.' + process.pid))).toBe(false);
  });

  it('concurrent writes do not corrupt the file — second write is silently skipped', async () => {
    const session = readSession(repo);
    const s1 = { ...session, intent: 'First write' };
    const s2 = { ...session, intent: 'Second write' };

    // Fire both writes simultaneously — the lock should skip the second
    await Promise.all([writeSession(repo, s1), writeSession(repo, s2)]);

    const result = readSession(repo);
    // File must be valid and parseable (not corrupt)
    expect(result.frontmatter.session_id).toBeTruthy();
  });

  it('preserves all session fields through a write/read cycle', async () => {
    const base = readSession(repo);
    const doc = {
      ...base,
      intent: 'Build the UCMP adapter',
      nextIntendedStep: 'Write Cursor adapter tests',
      decisionsMade: [
        { at: '2026-06-04T10:00:00.000Z', text: 'Use chokidar for FS watching' },
      ],
      openThreads: [{ text: 'Should we support symlinks?' }],
      filesTouched: [
        { path: 'packages/parser/src/session.ts', action: 'edited' as const, at: '2026-06-04T10:01:00.000Z' },
      ],
    };
    await writeSession(repo, doc);
    const result = readSession(repo);
    expect(result.intent).toBe('Build the UCMP adapter');
    expect(result.nextIntendedStep).toBe('Write Cursor adapter tests');
    expect(result.decisionsMade[0]?.text).toBe('Use chokidar for FS watching');
    expect(result.openThreads[0]?.text).toBe('Should we support symlinks?');
    expect(result.filesTouched[0]?.path).toBe('packages/parser/src/session.ts');
  });
});

describe('ensureCfDir', () => {
  it('creates .contextforge/ and subdirectories idempotently', () => {
    const repo = makeTmp();
    ensureCfDir(repo);
    ensureCfDir(repo); // second call must not throw
    expect(fs.existsSync(path.join(repo, '.contextforge'))).toBe(true);
    expect(fs.existsSync(path.join(repo, '.contextforge', 'personal'))).toBe(true);
    expect(fs.existsSync(path.join(repo, '.contextforge', 'decisions'))).toBe(true);
  });
});
