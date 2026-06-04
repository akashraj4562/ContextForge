import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import chalk from 'chalk';
import { v4 as uuidv4 } from 'uuid';
import {
  scaffoldContext,
  serializeSession,
  scaffoldSession,
  defaultConfig,
  serializeConfig,
} from '@contextforge/parser';
import { ensureCfDir, sessionPath, contextPath, configPath } from '@contextforge/daemon';
import { ClaudeCodeAdapter, CursorAdapter, CopilotAdapter, ClineAdapter, ContinueAdapter } from '@contextforge/adapters';

function isGitRepo(dir: string): boolean {
  try {
    execSync('git rev-parse --git-dir', { cwd: dir, stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function getGitEmail(): string {
  try {
    return execSync('git config user.email', { stdio: 'pipe' }).toString().trim();
  } catch {
    return '';
  }
}

function detectTools(_repoPath: string): string[] {
  const detected: string[] = [];
  if (fs.existsSync(path.join(os.homedir(), '.claude')))   detected.push('claude-code');
  if (fs.existsSync(path.join(os.homedir(), '.cursor')))   detected.push('cursor');
  if (fs.existsSync(path.join(os.homedir(), '.continue'))) detected.push('continue');
  // Copilot and Cline are VS Code extensions — always offer
  detected.push('github-copilot', 'cline');
  return detected;
}

function appendGitignore(repoPath: string): void {
  const gitignorePath = path.join(repoPath, '.gitignore');
  const MARKER = '# contextforge';
  const BLOCK = `\n${MARKER}\n.contextforge/personal/\n.contextforge/cache/\n`;

  if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, 'utf8');
    if (!content.includes(MARKER)) {
      fs.appendFileSync(gitignorePath, BLOCK, 'utf8');
    }
  } else {
    fs.writeFileSync(gitignorePath, BLOCK.trim() + '\n', 'utf8');
  }
}

export async function initCommand(opts: { yes?: boolean }): Promise<void> {
  const repoPath = process.cwd();

  if (!isGitRepo(repoPath)) {
    console.error(chalk.red('Error: ContextForge requires a git repository. Run `git init` first.'));
    process.exit(1);
  }

  const cfPath = path.join(repoPath, '.contextforge');
  if (fs.existsSync(path.join(cfPath, 'config.json'))) {
    console.log(chalk.yellow('ContextForge is already initialized in this repo.'));
    console.log(`Run ${chalk.cyan('contextforge status')} to check the current state.`);
    process.exit(0);
  }

  console.log(chalk.bold('\n  ContextForge — AI Development Operating System\n'));
  console.log('  Initializing .contextforge/ in ' + chalk.cyan(repoPath) + '\n');

  const repoName = path.basename(repoPath);
  const maintainer = getGitEmail() || 'unknown@example.com';
  const repoId = uuidv4();

  // 1. Create directory structure
  ensureCfDir(repoPath);

  // 2. Write CONTEXT.md
  if (!fs.existsSync(contextPath(repoPath))) {
    const contextContent = scaffoldContext({ repoId, repoName, maintainer });
    fs.writeFileSync(contextPath(repoPath), contextContent, 'utf8');
    console.log(chalk.green('  ✓') + '  Created .contextforge/CONTEXT.md');
  }

  // 3. Write session.md
  if (!fs.existsSync(sessionPath(repoPath))) {
    const sessionDoc = scaffoldSession({ repoPath });
    fs.writeFileSync(sessionPath(repoPath), serializeSession(sessionDoc), 'utf8');
    console.log(chalk.green('  ✓') + '  Created .contextforge/session.md');
  }

  // 4. Write config.json
  const config = defaultConfig(repoId);
  fs.writeFileSync(configPath(repoPath), serializeConfig(config), 'utf8');
  console.log(chalk.green('  ✓') + '  Created .contextforge/config.json');

  // 5. Write decisions/README.md
  const decisionsReadme = path.join(cfPath, 'decisions', 'README.md');
  if (!fs.existsSync(decisionsReadme)) {
    fs.writeFileSync(
      decisionsReadme,
      '# Decisions\n\nArchived decisions promoted from session.md. Append-only.\n',
      'utf8'
    );
  }

  // 6. Append to .gitignore
  appendGitignore(repoPath);
  console.log(chalk.green('  ✓') + '  Updated .gitignore');

  // 7. Install adapters
  const detectedTools = detectTools(repoPath);
  console.log('\n  Detected AI tools: ' + detectedTools.map((t) => chalk.cyan(t)).join(', '));

  const adapters = [
    { tool: 'claude-code',    adapter: new ClaudeCodeAdapter() },
    { tool: 'cursor',         adapter: new CursorAdapter() },
    { tool: 'github-copilot', adapter: new CopilotAdapter() },
    { tool: 'cline',          adapter: new ClineAdapter() },
    { tool: 'continue',       adapter: new ContinueAdapter() },
  ];

  for (const { tool, adapter } of adapters) {
    if (detectedTools.includes(tool)) {
      try {
        const result = await adapter.install(repoPath);
        if (result.ok) {
          console.log(chalk.green('  ✓') + `  Installed ${tool} adapter`);
        }
      } catch (err) {
        console.log(chalk.yellow('  ⚠') + `  ${tool} adapter: ${String(err)}`);
      }
    }
  }

  console.log('\n' + chalk.bold('  Done.') + '\n');
  console.log('  Next steps:');
  console.log(`  1. Edit ${chalk.cyan('.contextforge/CONTEXT.md')} — add your repo's purpose and architecture`);
  console.log(`  2. ${chalk.cyan('git add .contextforge && git commit -m "Add ContextForge"')}`);
  console.log(`  3. ${chalk.cyan('contextforge status')} — verify everything is working\n`);
}
