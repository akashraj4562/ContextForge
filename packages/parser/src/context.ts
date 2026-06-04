import matter from 'gray-matter';
import type { ContextDoc, ContextFrontmatter } from './types.js';
import { ContextFrontmatterSchema, UCMP_VERSION } from './types.js';

const SECTION_RE = /^## (.+)$/m;

function extractSection(body: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`## ${escaped}\\n([\\s\\S]*?)(?=\\n## |$)`);
  return re.exec(body)?.[1]?.trim() ?? '';
}

export function parseContext(raw: string): ContextDoc {
  const { data, content } = matter(raw);
  const frontmatter = ContextFrontmatterSchema.parse(data) as ContextFrontmatter;
  return {
    frontmatter,
    purpose: extractSection(content, 'Purpose'),
    architecture: extractSection(content, 'Architecture'),
    patterns: extractSection(content, 'Patterns and Conventions'),
    criticalConstraints: extractSection(content, 'Critical Constraints'),
    owners: extractSection(content, 'Owners'),
    recentDecisions: extractSection(content, 'Recent Decisions') || undefined,
    raw,
  };
}

export function serializeContext(doc: Omit<ContextDoc, 'raw'>): string {
  const fm = matter.stringify('', doc.frontmatter as Record<string, unknown>);
  const sections = [
    `## Purpose\n\n${doc.purpose}`,
    `## Architecture\n\n${doc.architecture}`,
    `## Patterns and Conventions\n\n${doc.patterns}`,
    `## Critical Constraints\n\n${doc.criticalConstraints}`,
    `## Owners\n\n${doc.owners}`,
  ];
  if (doc.recentDecisions) {
    sections.push(`## Recent Decisions\n\n${doc.recentDecisions}`);
  }
  return fm + '\n' + sections.join('\n\n') + '\n';
}

export function scaffoldContext(opts: {
  repoId: string;
  repoName: string;
  maintainer: string;
  maintainerTeam?: string;
}): string {
  const frontmatter: ContextFrontmatter = {
    ucmp_version: UCMP_VERSION,
    repo_id: opts.repoId,
    repo_name: opts.repoName,
    last_human_review: new Date().toISOString().slice(0, 10),
    maintainer: opts.maintainer,
    ...(opts.maintainerTeam ? { maintainer_team: opts.maintainerTeam } : {}),
  };
  return serializeContext({
    frontmatter,
    purpose: '_Describe what this repo exists to do in 1–2 sentences._',
    architecture:
      '_Describe the architecture in 3–6 sentences. Link ADRs if they exist._',
    patterns:
      '- _Add naming, error handling, test layout, and logging conventions here._',
    criticalConstraints:
      '- _Add load-bearing rules that must never be violated here._',
    owners: '| Path | Team | Slack |\n|---|---|---|\n| `/` | _your-team_ | _#channel_ |',
  });
}
