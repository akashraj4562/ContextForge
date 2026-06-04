import chalk from 'chalk';
import {
  appendDecision,
  appendThread,
} from '@contextforge/parser';
import { readSession, writeSession } from '@contextforge/daemon';

interface SessionOpts {
  note?: string;
  decide?: string;
  todo?: string;
}

export async function sessionCommand(opts: SessionOpts): Promise<void> {
  const repoPath = process.cwd();
  let session = readSession(repoPath);

  // If sub-command flags were passed, mutate and save
  if (opts.decide) {
    session = appendDecision(session, opts.decide);
    await writeSession(repoPath, session);
    console.log(chalk.green('  ✓') + '  Decision recorded.');
    return;
  }

  if (opts.todo) {
    session = appendThread(session, opts.todo);
    await writeSession(repoPath, session);
    console.log(chalk.green('  ✓') + '  Open thread added.');
    return;
  }

  // Default: display current session
  console.log(chalk.bold('\n  Current Session\n'));
  console.log(`  Tool:     ${chalk.cyan(session.frontmatter.active_tool)}`);
  console.log(`  Session:  ${session.frontmatter.session_id}`);
  console.log(`  Branch:   ${chalk.cyan(session.frontmatter.branch)}`);
  console.log(`  Started:  ${session.frontmatter.started}`);
  console.log(`  Updated:  ${session.frontmatter.last_updated}`);

  if (session.intent) {
    console.log(`\n  Intent:\n    ${chalk.italic(session.intent)}`);
  }

  if (session.nextIntendedStep) {
    console.log(`\n  Next step:\n    ${session.nextIntendedStep}`);
  }

  if (session.filesTouched.length > 0) {
    console.log('\n  Files touched:');
    for (const f of session.filesTouched) {
      console.log(`    ${chalk.dim(f.action.padEnd(8))} ${f.path}`);
    }
  }

  if (session.decisionsMade.length > 0) {
    console.log('\n  Decisions:');
    for (const d of session.decisionsMade) {
      console.log(`    ${chalk.dim(d.at.slice(0, 16))}  ${d.text}`);
    }
  }

  if (session.openThreads.length > 0) {
    console.log('\n  Open threads:');
    for (const t of session.openThreads) {
      console.log(`    ${chalk.yellow('○')} ${t.text}`);
    }
  }

  if (session.handoffSummary) {
    console.log('\n  Handoff summary:');
    console.log(`    ${chalk.italic(session.handoffSummary)}`);
  }

  console.log('');
}
