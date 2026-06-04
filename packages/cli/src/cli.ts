#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init.js';
import { statusCommand } from './commands/status.js';
import { sessionCommand } from './commands/session.js';
import { handoffCommand } from './commands/handoff.js';
import { installCommand } from './commands/install.js';
import { pushCommand } from './commands/push.js';

const program = new Command();

program
  .name('contextforge')
  .alias('cf')
  .description('ContextForge — AI Development Operating System (UCMP 0.1)')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize .contextforge/ in the current git repo')
  .option('--yes', 'Skip prompts and use defaults')
  .action(initCommand);

program
  .command('status')
  .description('Show ContextForge status for this repo')
  .action(statusCommand);

program
  .command('session')
  .description('Show or update the current session')
  .option('note <text>', 'Append a note to the session')
  .option('decide <text>', 'Record a decision')
  .option('todo <text>', 'Add an open thread')
  .action(sessionCommand);

program
  .command('handoff [note]')
  .description('Write a handoff summary before switching tools')
  .action(handoffCommand);

program
  .command('install')
  .description('Install adapters for detected AI tools')
  .option('--all', 'Install all supported adapters')
  .option('--tool <name>', 'Install a specific adapter (claude-code, cursor, github-copilot, cline, continue)')
  .action(installCommand);

program
  .command('push')
  .description('Push current session to the ContextForge dashboard')
  .option('--url <url>', 'Dashboard URL (default: $CONTEXTFORGE_DASHBOARD_URL or http://localhost:4141)')
  .option('--key <key>', 'API key (default: $CONTEXTFORGE_API_KEY)')
  .option('--dry-run', 'Print payload without sending')
  .action(pushCommand);

program.on('command:*', () => {
  console.error(chalk.red(`Unknown command: ${program.args.join(' ')}`));
  console.log(`Run ${chalk.cyan('contextforge --help')} to see available commands.`);
  process.exit(1);
});

program.parse(process.argv);
