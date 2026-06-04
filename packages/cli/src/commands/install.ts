import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import chalk from 'chalk';
import {
  ClaudeCodeAdapter,
  CursorAdapter,
  CopilotAdapter,
  ClineAdapter,
  ContinueAdapter,
  type ToolAdapter,
} from '@contextforge/adapters';

const ALL_ADAPTERS: { tool: string; label: string; adapter: ToolAdapter }[] = [
  { tool: 'claude-code',     label: 'Claude Code',     adapter: new ClaudeCodeAdapter() },
  { tool: 'cursor',          label: 'Cursor',           adapter: new CursorAdapter() },
  { tool: 'github-copilot',  label: 'GitHub Copilot',   adapter: new CopilotAdapter() },
  { tool: 'cline',           label: 'Cline',            adapter: new ClineAdapter() },
  { tool: 'continue',        label: 'Continue.dev',     adapter: new ContinueAdapter() },
];

function detectTools(): string[] {
  const detected: string[] = [];
  if (fs.existsSync(path.join(os.homedir(), '.claude')))    detected.push('claude-code');
  if (fs.existsSync(path.join(os.homedir(), '.cursor')))    detected.push('cursor');
  if (fs.existsSync(path.join(os.homedir(), '.continue')))  detected.push('continue');
  // Copilot and Cline are VS Code extensions — always offer them
  detected.push('github-copilot', 'cline');
  return detected;
}

interface InstallOpts {
  tool?: string;
  all?: boolean;
}

export async function installCommand(opts: InstallOpts): Promise<void> {
  const repoPath = process.cwd();
  const cfPath = path.join(repoPath, '.contextforge');

  if (!fs.existsSync(cfPath)) {
    console.error(chalk.red('\n  ContextForge not initialized.'));
    console.log(`  Run ${chalk.cyan('contextforge init')} first.\n`);
    process.exit(1);
  }

  console.log(chalk.bold('\n  ContextForge — Install Adapters\n'));

  let targets: typeof ALL_ADAPTERS;

  if (opts.tool) {
    const found = ALL_ADAPTERS.find((a) => a.tool === opts.tool);
    if (!found) {
      console.error(chalk.red(`  Unknown tool: ${opts.tool}`));
      console.log(`  Available: ${ALL_ADAPTERS.map((a) => a.tool).join(', ')}\n`);
      process.exit(1);
    }
    targets = [found];
  } else if (opts.all) {
    targets = ALL_ADAPTERS;
  } else {
    const detected = detectTools();
    targets = ALL_ADAPTERS.filter((a) => detected.includes(a.tool));
    if (targets.length === 0) {
      console.log(chalk.yellow('  No AI tools detected.'));
      console.log(`  Use ${chalk.cyan('--all')} to install all adapters.\n`);
      return;
    }
    console.log('  Auto-detected: ' + targets.map((a) => chalk.cyan(a.tool)).join(', ') + '\n');
  }

  let ok = 0;
  let fail = 0;
  for (const { tool, label, adapter } of targets) {
    try {
      const result = await adapter.install(repoPath);
      if (result.ok) {
        console.log(chalk.green('  ✓') + `  ${label}`);
        ok++;
      } else {
        console.log(chalk.yellow('  ⚠') + `  ${label}: ${result.message}`);
        fail++;
      }
    } catch (err) {
      console.log(chalk.red('  ✗') + `  ${tool}: ${String(err)}`);
      fail++;
    }
  }

  console.log('');
  if (fail === 0) {
    console.log(`  ${chalk.green(String(ok))} adapter(s) installed.\n`);
  } else {
    console.log(`  ${chalk.green(String(ok))} installed, ${chalk.red(String(fail))} failed.\n`);
  }
}
