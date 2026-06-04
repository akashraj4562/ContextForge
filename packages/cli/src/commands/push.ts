import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import chalk from 'chalk';
import { readSession, configPath } from '@contextforge/daemon';
import { parseConfig } from '@contextforge/parser';

const DEFAULT_DASHBOARD_URL = 'http://localhost:4141';

interface PushOpts {
  url?: string;
  key?: string;
  dryRun?: boolean;
}

function detectGitHubOrg(repoPath: string): string | undefined {
  try {
    const remote = execSync('git remote get-url origin', { cwd: repoPath, stdio: 'pipe' })
      .toString().trim();
    // https://github.com/ORG/REPO.git  or  git@github.com:ORG/REPO.git
    const m = /github\.com[:/]([^/]+)\//.exec(remote);
    return m?.[1] ?? undefined;
  } catch {
    return undefined;
  }
}

function getRepoName(repoPath: string): string {
  const contextMdPath = path.join(repoPath, '.contextforge', 'CONTEXT.md');
  if (fs.existsSync(contextMdPath)) {
    const raw = fs.readFileSync(contextMdPath, 'utf8');
    const m = /repo_name:\s*['"]?(.+?)['"]?\s*$/m.exec(raw);
    if (m?.[1]) return m[1].trim();
  }
  return path.basename(repoPath);
}

export async function pushCommand(opts: PushOpts): Promise<void> {
  const repoPath = process.cwd();
  const cfPath = path.join(repoPath, '.contextforge');

  if (!fs.existsSync(cfPath)) {
    console.error(chalk.red('\n  ContextForge not initialized.'));
    console.log(`  Run ${chalk.cyan('contextforge init')} first.\n`);
    process.exit(1);
  }

  const cfgPath = configPath(repoPath);
  if (!fs.existsSync(cfgPath)) {
    console.error(chalk.red('\n  .contextforge/config.json not found.'));
    console.log(`  Run ${chalk.cyan('contextforge init')} to create it.\n`);
    process.exit(1);
  }

  const config = parseConfig(fs.readFileSync(cfgPath, 'utf8'));
  const session = readSession(repoPath);
  const orgName = detectGitHubOrg(repoPath);
  const repoName = getRepoName(repoPath);

  const dashboardUrl = opts.url ?? process.env['CONTEXTFORGE_DASHBOARD_URL'] ?? DEFAULT_DASHBOARD_URL;
  const apiKey = opts.key ?? process.env['CONTEXTFORGE_API_KEY'];

  const payload = {
    session_id:          session.frontmatter.session_id,
    repo_id:             config.repo_id,
    repo_name:           repoName,
    user_email:          session.frontmatter.user || undefined,
    device:              session.frontmatter.device,
    branch:              session.frontmatter.branch,
    active_tool:         session.frontmatter.active_tool,
    prior_tool:          session.frontmatter.prior_tool ?? undefined,
    intent:              session.intent || undefined,
    next_intended_step:  session.nextIntendedStep || undefined,
    handoff_summary:     session.handoffSummary,
    decisions_count:     session.decisionsMade.length,
    files_touched_count: session.filesTouched.length,
    open_threads_count:  session.openThreads.length,
    last_updated:        session.frontmatter.last_updated,
    started_at:          session.frontmatter.started,
    org_name:            orgName,
    raw: {
      frontmatter:       session.frontmatter,
      intent:            session.intent,
      filesTouched:      session.filesTouched,
      decisionsMade:     session.decisionsMade,
      openThreads:       session.openThreads,
      nextIntendedStep:  session.nextIntendedStep,
      handoffSummary:    session.handoffSummary,
    },
  };

  if (opts.dryRun) {
    console.log(chalk.bold('\n  [dry-run] Would POST to:'), chalk.cyan(`${dashboardUrl}/api/sessions`));
    if (apiKey) console.log(`  API key: ${chalk.dim(apiKey.slice(0, 12) + '…')}`);
    if (orgName) console.log(`  Org: ${chalk.cyan(orgName)}`);
    console.log('\n' + JSON.stringify(payload, null, 2) + '\n');
    return;
  }

  console.log(chalk.bold('\n  Pushing session to dashboard…'));
  console.log(`  URL: ${chalk.dim(dashboardUrl)}`);
  if (orgName) console.log(`  Org: ${chalk.cyan(orgName)}`);
  if (!apiKey) console.log(chalk.yellow('  No API key set — push will be unauthenticated.'));

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-CF-Key'] = apiKey;

  const res = await fetch(`${dashboardUrl}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error(chalk.red(`\n  Push failed (${res.status}): ${body}\n`));
    process.exit(1);
  }

  const data = (await res.json()) as { id: string };
  console.log(chalk.green('  ✓') + `  Session pushed (id: ${chalk.dim(data.id)})\n`);
}
