/**
 * SessionStore: atomic read/write of session.md with crash-safe tmp+rename.
 * Single-writer guarantee enforced by a lockfile (O_EXCL) — works cross-process.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  parseSession,
  serializeSession,
  scaffoldSession,
  type SessionDoc,
} from '@contextforge/parser';

export function cfDir(repoPath: string): string {
  return path.join(repoPath, '.contextforge');
}

export function sessionPath(repoPath: string): string {
  return path.join(cfDir(repoPath), 'session.md');
}

export function contextPath(repoPath: string): string {
  return path.join(cfDir(repoPath), 'CONTEXT.md');
}

export function configPath(repoPath: string): string {
  return path.join(cfDir(repoPath), 'config.json');
}

export function readSession(repoPath: string): SessionDoc {
  const p = sessionPath(repoPath);
  if (!fs.existsSync(p)) {
    return scaffoldSession({ repoPath });
  }
  try {
    return parseSession(fs.readFileSync(p, 'utf8'));
  } catch {
    // Corrupt session file — scaffold fresh to avoid blocking the daemon
    return scaffoldSession({ repoPath });
  }
}

export async function writeSession(repoPath: string, doc: SessionDoc): Promise<void> {
  const lockPath = sessionPath(repoPath) + '.lock';
  let lockFd: number | null = null;
  try {
    // O_EXCL guarantees atomicity even across processes on the same host
    lockFd = fs.openSync(lockPath, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY);
  } catch {
    // Lock held by another process — skip; next debounce will pick up
    return;
  }
  try {
    const p = sessionPath(repoPath);
    const tmp = p + '.tmp.' + process.pid;
    const serialized = serializeSession(doc);
    await fs.promises.writeFile(tmp, serialized, 'utf8');
    await fs.promises.rename(tmp, p);
  } finally {
    if (lockFd !== null) {
      fs.closeSync(lockFd);
      try { fs.unlinkSync(lockPath); } catch { /* ignore — file already gone */ }
    }
  }
}

export function ensureCfDir(repoPath: string): void {
  const dir = cfDir(repoPath);
  const personal = path.join(dir, 'personal');
  const decisions = path.join(dir, 'decisions');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(personal)) fs.mkdirSync(personal, { recursive: true });
  if (!fs.existsSync(decisions)) fs.mkdirSync(decisions, { recursive: true });
}
