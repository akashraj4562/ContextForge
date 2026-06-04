/**
 * E2E handoff tests (TASK-207, TASK-208).
 *
 * TASK-207: Copilot → Claude Code handoff
 *   Simulates a Copilot session writing state to session.md, then a Claude Code
 *   session opening the same repo and reading that state — verifying continuity.
 *
 * TASK-208: Cross-device git handoff
 *   Simulates committing session.md on "device A", checking it out on "device B"
 *   (a second tmp dir), and verifying that readSession recovers the full state.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  readSession,
  writeSession,
  ensureCfDir,
  sessionPath,
  cfDir,
} from '../store.js';
import {
  appendDecision,
  appendFileTouched,
  appendThread,
  switchTool,
} from '@contextforge/parser';

// ─── helpers ────────────────────────────────────────────────────────────────

function makeTmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cf-e2e-'));
}

function initGitRepo(dir: string): void {
  execSync('git init', { cwd: dir, stdio: 'pipe' });
  execSync('git config user.email "test@contextforge.dev"', { cwd: dir, stdio: 'pipe' });
  execSync('git config user.name "CF Test"', { cwd: dir, stdio: 'pipe' });
}

function gitCommitAll(dir: string, message: string): void {
  execSync('git add -A', { cwd: dir, stdio: 'pipe' });
  execSync(`git commit -m "${message}"`, { cwd: dir, stdio: 'pipe' });
}

// ─── TASK-207: Copilot → Claude Code handoff ────────────────────────────────

describe('TASK-207: Copilot → Claude Code handoff', () => {
  let repo: string;

  beforeEach(() => {
    repo = makeTmp();
    ensureCfDir(repo);
  });

  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it('Claude Code reads session state written by a Copilot session', async () => {
    // ── Phase 1: Simulate a Copilot session writing state ──
    let copilotSession = readSession(repo);

    // Copilot detects itself as the active tool
    copilotSession = switchTool(copilotSession, 'github-copilot');
    copilotSession = {
      ...copilotSession,
      intent: 'Refactor auth middleware to use JWT',
    };
    copilotSession = appendFileTouched(copilotSession, {
      path: 'src/middleware/auth.ts',
      action: 'edited',
      at: new Date().toISOString(),
    });
    copilotSession = appendDecision(copilotSession, 'Use RS256 instead of HS256 for JWT signing');
    copilotSession = appendThread(copilotSession, 'Need to migrate existing sessions — check expiry policy');
    copilotSession = {
      ...copilotSession,
      nextIntendedStep: 'Update token validation in src/api/routes/user.ts',
      handoffSummary:
        'Working on: Refactor auth middleware. Decisions: RS256. Files touched: src/middleware/auth.ts. Next step: Update token validation.',
    };
    await writeSession(repo, copilotSession);

    // ── Phase 2: Simulate Claude Code opening the same repo ──
    // Claude Code reads the session.md that Copilot wrote.
    const claudeSession = readSession(repo);
    const switched = switchTool(claudeSession, 'claude-code');

    // Verify all Copilot state survived the handoff
    expect(switched.frontmatter.prior_tool).toBe('github-copilot');
    expect(switched.frontmatter.active_tool).toBe('claude-code');
    expect(switched.intent).toBe('Refactor auth middleware to use JWT');
    expect(switched.nextIntendedStep).toBe('Update token validation in src/api/routes/user.ts');
    expect(switched.handoffSummary).toContain('RS256');
    expect(switched.decisionsMade.some((d) => d.text.includes('RS256'))).toBe(true);
    expect(switched.filesTouched.some((f) => f.path === 'src/middleware/auth.ts')).toBe(true);
    expect(switched.openThreads.some((t) => t.text.includes('expiry policy'))).toBe(true);
  });

  it('handoff preserves tool trace across tool switch', async () => {
    let session = readSession(repo);
    session = switchTool(session, 'github-copilot');
    await writeSession(repo, session);

    // Claude Code reads and switches — prior tool switch should be in trace
    const read = readSession(repo);
    const switched = switchTool(read, 'claude-code');

    // Both switch events should be in trace
    const switchEvents = switched.toolTrace.filter((e) => e.event.startsWith('switched to'));
    expect(switchEvents.length).toBeGreaterThanOrEqual(2);
    expect(switchEvents.some((e) => e.event.includes('github-copilot'))).toBe(true);
    expect(switchEvents.some((e) => e.event.includes('claude-code'))).toBe(true);
  });

  it('handoff summary written by Copilot is readable by Claude Code', async () => {
    let session = readSession(repo);
    session = switchTool(session, 'github-copilot');
    session = {
      ...session,
      handoffSummary: 'Next step: add rate limiting to POST /api/auth/login',
    };
    await writeSession(repo, session);

    const claude = readSession(repo);
    expect(claude.handoffSummary).toBe('Next step: add rate limiting to POST /api/auth/login');
  });
});

// ─── TASK-208: Cross-device git handoff ─────────────────────────────────────

describe('TASK-208: Cross-device git handoff', () => {
  let deviceA: string;
  let deviceB: string;

  beforeEach(() => {
    deviceA = makeTmp();
    deviceB = makeTmp();
  });

  afterEach(() => {
    fs.rmSync(deviceA, { recursive: true, force: true });
    fs.rmSync(deviceB, { recursive: true, force: true });
  });

  it('session.md committed on device A is fully readable on device B after checkout', async () => {
    // ── Device A: work, write session.md, commit ──
    initGitRepo(deviceA);
    ensureCfDir(deviceA);

    let sessionA = readSession(deviceA);
    sessionA = switchTool(sessionA, 'cursor');
    sessionA = {
      ...sessionA,
      intent: 'Add dark mode toggle to settings page',
      nextIntendedStep: 'Wire toggle to Tailwind dark class on <html>',
    };
    sessionA = appendDecision(sessionA, 'Use CSS class strategy, not media query — allows manual override');
    sessionA = appendFileTouched(sessionA, {
      path: 'app/settings/page.tsx',
      action: 'edited',
      at: new Date().toISOString(),
    });
    sessionA = appendThread(sessionA, 'Confirm dark mode persists across page reload — needs localStorage');
    await writeSession(deviceA, sessionA);

    // Commit .contextforge/ to git on device A
    gitCommitAll(deviceA, 'feat: dark mode toggle WIP — contextforge session');

    // ── Device B: copy the committed .contextforge/ (simulating git clone/pull) ──
    // Copy .contextforge directory from A to B (simulates git pull)
    const cfSrc = cfDir(deviceA);
    const cfDst = cfDir(deviceB);
    fs.mkdirSync(cfDst, { recursive: true });
    for (const file of fs.readdirSync(cfSrc)) {
      const src = path.join(cfSrc, file);
      const dst = path.join(cfDst, file);
      if (fs.statSync(src).isFile()) {
        fs.copyFileSync(src, dst);
      }
    }

    // ── Device B: open the repo, switch tool, verify full state ──
    const sessionB = readSession(deviceB);
    const switched = switchTool(sessionB, 'claude-code');

    expect(switched.frontmatter.prior_tool).toBe('cursor');
    expect(switched.frontmatter.active_tool).toBe('claude-code');
    expect(switched.intent).toBe('Add dark mode toggle to settings page');
    expect(switched.nextIntendedStep).toBe('Wire toggle to Tailwind dark class on <html>');
    expect(switched.decisionsMade.some((d) => d.text.includes('CSS class strategy'))).toBe(true);
    expect(switched.filesTouched.some((f) => f.path === 'app/settings/page.tsx')).toBe(true);
    expect(switched.openThreads.some((t) => t.text.includes('localStorage'))).toBe(true);
  });

  it('session_id is preserved across the git handoff', async () => {
    initGitRepo(deviceA);
    ensureCfDir(deviceA);

    const sessionA = readSession(deviceA);
    await writeSession(deviceA, sessionA);
    gitCommitAll(deviceA, 'chore: initial contextforge session');

    // Copy to device B
    const cfSrc = cfDir(deviceA);
    const cfDst = cfDir(deviceB);
    fs.mkdirSync(cfDst, { recursive: true });
    for (const file of fs.readdirSync(cfSrc)) {
      const src = path.join(cfSrc, file);
      const dst = path.join(cfDst, file);
      if (fs.statSync(src).isFile()) fs.copyFileSync(src, dst);
    }

    const sessionB = readSession(deviceB);
    // Same session_id — device B is continuing the same session, not starting fresh
    expect(sessionB.frontmatter.session_id).toBe(sessionA.frontmatter.session_id);
  });

  it('device B can continue adding state and device A can re-pull it', async () => {
    initGitRepo(deviceA);
    initGitRepo(deviceB);
    ensureCfDir(deviceA);

    // Device A writes initial state
    let sessionA = readSession(deviceA);
    sessionA = { ...sessionA, intent: 'Build search feature' };
    await writeSession(deviceA, sessionA);
    gitCommitAll(deviceA, 'contextforge: initial session');

    // Copy to device B (git pull simulation) — only copy files, not subdirs
    const cfDst = cfDir(deviceB);
    fs.mkdirSync(cfDst, { recursive: true });
    for (const f of fs.readdirSync(cfDir(deviceA))) {
      const src = path.join(cfDir(deviceA), f);
      if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(cfDst, f));
    }

    // Device B adds a decision and commits
    let sessionB = readSession(deviceB);
    sessionB = appendDecision(sessionB, 'Use Postgres full-text search, not Elasticsearch');
    await writeSession(deviceB, sessionB);
    gitCommitAll(deviceB, 'contextforge: add search decision');

    // Pull device B changes back to device A (copy back)
    for (const f of fs.readdirSync(cfDir(deviceB))) {
      const src = path.join(cfDir(deviceB), f);
      if (fs.statSync(src).isFile()) {
        fs.copyFileSync(src, path.join(cfDir(deviceA), f));
      }
    }

    // Device A reads the merged state
    const merged = readSession(deviceA);
    expect(merged.intent).toBe('Build search feature');
    expect(merged.decisionsMade.some((d) => d.text.includes('Postgres full-text search'))).toBe(true);
  });
});
