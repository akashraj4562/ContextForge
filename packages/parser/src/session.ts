import matter from 'gray-matter';
import { v4 as uuidv4 } from 'uuid';
import type {
  Decision,
  FileTouched,
  OpenThread,
  SessionDoc,
  SessionFrontmatter,
  ToolName,
  ToolTraceEvent,
} from './types.js';
import { SessionFrontmatterSchema, UCMP_VERSION } from './types.js';
import os from 'node:os';
import { execSync } from 'node:child_process';

function gitBranch(repoPath: string): string {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { cwd: repoPath, stdio: 'pipe' })
      .toString()
      .trim();
  } catch {
    return 'unknown';
  }
}

function gitCommit(repoPath: string): string {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: repoPath, stdio: 'pipe' })
      .toString()
      .trim();
  } catch {
    return 'unknown';
  }
}

function gitUser(): string {
  try {
    return execSync('git config user.email', { stdio: 'pipe' }).toString().trim();
  } catch {
    return 'unknown';
  }
}

function extractSection(body: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`## ${escaped}\\n([\\s\\S]*?)(?=\\n## |$)`);
  return re.exec(body)?.[1]?.trim() ?? '';
}

function parseFilesTouched(raw: string): FileTouched[] {
  if (!raw) return [];
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('-'))
    .map((l) => {
      const m = /^- (.+?) \((\w+)\)(?: at (.+))?$/.exec(l);
      if (!m) return null;
      return {
        path: m[1] ?? '',
        action: (m[2] as FileTouched['action']) ?? 'edited',
        at: m[3] ?? new Date().toISOString(),
      } satisfies FileTouched;
    })
    .filter((x): x is FileTouched => x !== null);
}

function parseDecisions(raw: string): Decision[] {
  if (!raw) return [];
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('-'))
    .map((l) => {
      const m = /^- (\d{4}-\d{2}-\d{2}T[\d:.Z+-]+): (.+)$/.exec(l);
      if (!m) return { at: new Date().toISOString(), text: l.slice(2) };
      return { at: m[1] ?? '', text: m[2] ?? '' };
    });
}

function parseOpenThreads(raw: string): OpenThread[] {
  if (!raw) return [];
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('-'))
    .map((l) => ({ text: l.slice(2) }));
}

function parseToolTrace(raw: string): ToolTraceEvent[] {
  if (!raw) return [];
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('-'))
    .map((l) => {
      const m = /^- (\S+) \[(\S+)\] (.+)$/.exec(l);
      if (!m) return null;
      return {
        at: m[1] ?? '',
        tool: (m[2] ?? 'unknown') as ToolName | 'user',
        event: m[3] ?? '',
      } satisfies ToolTraceEvent;
    })
    .filter((x): x is ToolTraceEvent => x !== null);
}

export function parseSession(raw: string): SessionDoc {
  const { data, content } = matter(raw);
  const frontmatter = SessionFrontmatterSchema.parse(data) as SessionFrontmatter;

  return {
    frontmatter,
    intent: extractSection(content, 'Intent'),
    filesTouched: parseFilesTouched(extractSection(content, 'Files Touched (this session)')),
    decisionsMade: parseDecisions(extractSection(content, 'Decisions Made')),
    openThreads: parseOpenThreads(extractSection(content, 'Open Threads')),
    nextIntendedStep: extractSection(content, 'Next Intended Step'),
    handoffSummary: extractSection(content, 'Handoff Summary') || undefined,
    toolTrace: parseToolTrace(extractSection(content, 'Tool Trace (last 50 events)')),
    raw,
  };
}

export function serializeSession(doc: Omit<SessionDoc, 'raw'>): string {
  const fm = matter.stringify('', doc.frontmatter as unknown as Record<string, unknown>);

  const filesTouchedMd =
    doc.filesTouched.length > 0
      ? doc.filesTouched.map((f) => `- ${f.path} (${f.action}) at ${f.at}`).join('\n')
      : '_None yet._';

  const decisionsMd =
    doc.decisionsMade.length > 0
      ? doc.decisionsMade.map((d) => `- ${d.at}: ${d.text}`).join('\n')
      : '_None yet._';

  const threadsMd =
    doc.openThreads.length > 0
      ? doc.openThreads.map((t) => `- ${t.text}`).join('\n')
      : '_None._';

  const traceMd =
    doc.toolTrace.length > 0
      ? doc.toolTrace
          .slice(-50)
          .map((e) => `- ${e.at} [${e.tool}] ${e.event}`)
          .join('\n')
      : '_No events yet._';

  const sections = [
    `## Intent\n\n${doc.intent || '_Not set._'}`,
    `## Files Touched (this session)\n\n${filesTouchedMd}`,
    `## Decisions Made\n\n${decisionsMd}`,
    `## Open Threads\n\n${threadsMd}`,
    `## Next Intended Step\n\n${doc.nextIntendedStep || '_Not set._'}`,
    `## Tool Trace (last 50 events)\n\n${traceMd}`,
  ];

  if (doc.handoffSummary) {
    sections.push(`## Handoff Summary\n\n${doc.handoffSummary}`);
  }

  return fm + '\n' + sections.join('\n\n') + '\n';
}

export function scaffoldSession(opts: {
  repoPath: string;
  activeTool?: ToolName;
}): SessionDoc {
  const now = new Date().toISOString();
  const frontmatter: SessionFrontmatter = {
    ucmp_version: UCMP_VERSION,
    session_id: uuidv4(),
    started: now,
    last_updated: now,
    active_tool: opts.activeTool ?? 'unknown',
    prior_tool: null,
    prior_session: null,
    device: os.hostname(),
    user: gitUser(),
    branch: gitBranch(opts.repoPath),
    commit_at_start: gitCommit(opts.repoPath),
  };

  return {
    frontmatter,
    intent: '',
    filesTouched: [],
    decisionsMade: [],
    openThreads: [],
    nextIntendedStep: '',
    toolTrace: [],
    raw: '',
  };
}

export function appendFileTouched(doc: SessionDoc, file: FileTouched): SessionDoc {
  const existing = doc.filesTouched.find((f) => f.path === file.path);
  if (existing) {
    return {
      ...doc,
      filesTouched: doc.filesTouched.map((f) =>
        f.path === file.path ? { ...f, action: file.action, at: file.at } : f
      ),
      frontmatter: { ...doc.frontmatter, last_updated: new Date().toISOString() },
    };
  }
  return {
    ...doc,
    filesTouched: [...doc.filesTouched, file],
    frontmatter: { ...doc.frontmatter, last_updated: new Date().toISOString() },
  };
}

export function appendDecision(doc: SessionDoc, text: string): SessionDoc {
  return {
    ...doc,
    decisionsMade: [...doc.decisionsMade, { at: new Date().toISOString(), text }],
    frontmatter: { ...doc.frontmatter, last_updated: new Date().toISOString() },
  };
}

export function appendThread(doc: SessionDoc, text: string): SessionDoc {
  return {
    ...doc,
    openThreads: [...doc.openThreads, { text }],
    frontmatter: { ...doc.frontmatter, last_updated: new Date().toISOString() },
  };
}

export function appendTrace(doc: SessionDoc, event: ToolTraceEvent): SessionDoc {
  return {
    ...doc,
    toolTrace: [...doc.toolTrace, event].slice(-50),
    frontmatter: { ...doc.frontmatter, last_updated: new Date().toISOString() },
  };
}

export function switchTool(doc: SessionDoc, newTool: ToolName): SessionDoc {
  return {
    ...doc,
    frontmatter: {
      ...doc.frontmatter,
      prior_tool: doc.frontmatter.active_tool,
      active_tool: newTool,
      last_updated: new Date().toISOString(),
    },
    toolTrace: [
      ...doc.toolTrace,
      { at: new Date().toISOString(), tool: 'user' as const, event: `switched to ${newTool}` } satisfies ToolTraceEvent,
    ].slice(-50),
  };
}
