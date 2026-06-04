import chalk from 'chalk';
import { readSession, writeSession } from '@contextforge/daemon';

export async function handoffCommand(note?: string): Promise<void> {
  const repoPath = process.cwd();
  let session = readSession(repoPath);

  const summary = buildHandoffSummary(session, note);

  session = {
    ...session,
    handoffSummary: summary,
    nextIntendedStep: note ?? session.nextIntendedStep,
    frontmatter: {
      ...session.frontmatter,
      last_updated: new Date().toISOString(),
    },
  };

  await writeSession(repoPath, session);

  console.log(chalk.bold('\n  Handoff written to session.md\n'));
  console.log(chalk.dim('  ─────────────────────────────────────'));
  console.log('  ' + summary.split('\n').join('\n  '));
  console.log(chalk.dim('  ─────────────────────────────────────'));
  console.log('\n  The next AI tool will read this when it opens this repo.\n');
}

function buildHandoffSummary(
  session: Awaited<ReturnType<typeof readSession>>,
  note?: string
): string {
  const parts: string[] = [];

  if (session.intent) {
    parts.push(`Working on: ${session.intent}.`);
  }

  if (session.decisionsMade.length > 0) {
    const last = session.decisionsMade.slice(-3);
    parts.push(
      `Decisions: ${last.map((d) => d.text).join('; ')}.`
    );
  }

  if (session.filesTouched.length > 0) {
    const files = session.filesTouched.slice(-5).map((f) => f.path);
    parts.push(`Files touched: ${files.join(', ')}.`);
  }

  if (session.openThreads.length > 0) {
    const threads = session.openThreads.map((t) => t.text);
    parts.push(`Open: ${threads.join('; ')}.`);
  }

  if (note) {
    parts.push(`Next step: ${note}`);
  } else if (session.nextIntendedStep) {
    parts.push(`Next step: ${session.nextIntendedStep}`);
  }

  return parts.join(' ') || 'Session state saved. Resume from .contextforge/session.md.';
}
