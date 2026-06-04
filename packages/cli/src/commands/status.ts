import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { readSession, contextPath, configPath } from '@contextforge/daemon';
import { ClaudeCodeAdapter, CursorAdapter, CopilotAdapter, ClineAdapter, ContinueAdapter } from '@contextforge/adapters';

export async function statusCommand(): Promise<void> {
  const repoPath = process.cwd();
  const cfPath = path.join(repoPath, '.contextforge');

  if (!fs.existsSync(cfPath)) {
    console.log(chalk.yellow('\n  ContextForge not initialized in this repo.'));
    console.log(`  Run ${chalk.cyan('contextforge init')} to get started.\n`);
    return;
  }

  console.log(chalk.bold('\n  ContextForge Status\n'));

  // Files
  const hasContext = fs.existsSync(contextPath(repoPath));
  const hasConfig = fs.existsSync(configPath(repoPath));
  console.log('  Files:');
  console.log(`    ${hasContext ? chalk.green('✓') : chalk.red('✗')}  CONTEXT.md`);
  console.log(`    ${chalk.green('✓')}  session.md`);
  console.log(`    ${hasConfig ? chalk.green('✓') : chalk.red('✗')}  config.json`);

  // Session
  const session = readSession(repoPath);
  console.log('\n  Session:');
  console.log(`    Tool:     ${chalk.cyan(session.frontmatter.active_tool)}`);
  console.log(`    Branch:   ${chalk.cyan(session.frontmatter.branch)}`);
  console.log(`    Device:   ${session.frontmatter.device}`);
  console.log(`    Updated:  ${session.frontmatter.last_updated}`);
  if (session.intent) {
    console.log(`    Intent:   ${chalk.italic(session.intent)}`);
  }
  if (session.filesTouched.length > 0) {
    console.log(`    Files:    ${session.filesTouched.length} touched this session`);
  }
  if (session.openThreads.length > 0) {
    console.log(`    Threads:  ${chalk.yellow(String(session.openThreads.length))} open`);
  }

  // Adapters
  const adapters = [
    { name: 'Claude Code',    adapter: new ClaudeCodeAdapter() },
    { name: 'Cursor',         adapter: new CursorAdapter() },
    { name: 'GitHub Copilot', adapter: new CopilotAdapter() },
    { name: 'Cline',          adapter: new ClineAdapter() },
    { name: 'Continue.dev',   adapter: new ContinueAdapter() },
  ];

  console.log('\n  Adapters:');
  for (const { name, adapter } of adapters) {
    const installed = await adapter.isInstalled(repoPath);
    console.log(`    ${installed ? chalk.green('✓') : chalk.dim('○')}  ${name}`);
  }

  console.log('');
}
