import { describe, it, expect } from 'vitest';
import {
  scaffoldSession,
  serializeSession,
  parseSession,
  appendFileTouched,
  appendDecision,
  appendThread,
  appendTrace,
  switchTool,
} from '../session.js';

describe('session round-trip', () => {
  it('serializes and re-parses a scaffolded session without data loss', () => {
    const doc = scaffoldSession({ repoPath: process.cwd() });
    const serialized = serializeSession(doc);
    const reparsed = parseSession(serialized);

    expect(reparsed.frontmatter.session_id).toBe(doc.frontmatter.session_id);
    expect(reparsed.frontmatter.ucmp_version).toBe('0.1.0');
    expect(reparsed.filesTouched).toEqual([]);
    expect(reparsed.decisionsMade).toEqual([]);
    expect(reparsed.openThreads).toEqual([]);
  });

  it('appends files touched and round-trips', () => {
    let doc = scaffoldSession({ repoPath: process.cwd() });
    doc = appendFileTouched(doc, {
      path: 'src/auth/route.ts',
      action: 'edited',
      at: '2026-06-04T10:00:00Z',
    });
    const serialized = serializeSession(doc);
    const reparsed = parseSession(serialized);

    expect(reparsed.filesTouched).toHaveLength(1);
    expect(reparsed.filesTouched[0]?.path).toBe('src/auth/route.ts');
    expect(reparsed.filesTouched[0]?.action).toBe('edited');
  });

  it('appends decisions and round-trips', () => {
    let doc = scaffoldSession({ repoPath: process.cwd() });
    doc = appendDecision(doc, 'chose JWT in httpOnly cookie over Bearer header');
    const serialized = serializeSession(doc);
    const reparsed = parseSession(serialized);

    expect(reparsed.decisionsMade).toHaveLength(1);
    expect(reparsed.decisionsMade[0]?.text).toContain('JWT');
  });

  it('appends open threads and round-trips', () => {
    let doc = scaffoldSession({ repoPath: process.cwd() });
    doc = appendThread(doc, 'Handle token refresh edge case — deferred');
    const serialized = serializeSession(doc);
    const reparsed = parseSession(serialized);

    expect(reparsed.openThreads).toHaveLength(1);
    expect(reparsed.openThreads[0]?.text).toContain('token refresh');
  });

  it('truncates tool trace to last 50 events', () => {
    let doc = scaffoldSession({ repoPath: process.cwd() });
    for (let i = 0; i < 60; i++) {
      doc = appendTrace(doc, {
        at: new Date().toISOString(),
        tool: 'claude-code',
        event: `event-${i}`,
      });
    }
    expect(doc.toolTrace).toHaveLength(50);
  });

  it('switches active tool and records prior_tool', () => {
    let doc = scaffoldSession({ repoPath: process.cwd(), activeTool: 'github-copilot' });
    doc = switchTool(doc, 'claude-code');

    expect(doc.frontmatter.active_tool).toBe('claude-code');
    expect(doc.frontmatter.prior_tool).toBe('github-copilot');
  });

  it('switching tool does not lose existing decisions', () => {
    let doc = scaffoldSession({ repoPath: process.cwd(), activeTool: 'github-copilot' });
    doc = appendDecision(doc, 'chose flat fee over percentage');
    doc = switchTool(doc, 'claude-code');
    const serialized = serializeSession(doc);
    const reparsed = parseSession(serialized);

    expect(reparsed.decisionsMade).toHaveLength(1);
    expect(reparsed.frontmatter.active_tool).toBe('claude-code');
  });
});

describe('session with handoff summary', () => {
  it('serializes and parses handoff summary', () => {
    let doc = scaffoldSession({ repoPath: process.cwd() });
    doc = { ...doc, handoffSummary: 'Working on auth rate limiting. Decided JWT cookie. Next: wire /api/auth/refresh.' };
    const serialized = serializeSession(doc);
    const reparsed = parseSession(serialized);

    expect(reparsed.handoffSummary).toContain('rate limiting');
  });
});
