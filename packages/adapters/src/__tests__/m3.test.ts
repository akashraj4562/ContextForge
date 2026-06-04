/**
 * M3 adapter tests: ClineAdapter + ContinueAdapter
 *
 * ClineAdapter   (TASK-204) — .clinerules injection
 * ContinueAdapter (TASK-205) — ~/.continue/config.json systemMessage patch
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ClineAdapter } from '../tools/cline.js';
import { ContinueAdapter } from '../tools/continue.js';
import { hasBlock } from '../base.js';

// ─── helpers ────────────────────────────────────────────────────────────────

function makeTmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cf-m3-'));
}

// ─── ClineAdapter ────────────────────────────────────────────────────────────

describe('ClineAdapter', () => {
  let repo: string;
  let adapter: ClineAdapter;

  beforeEach(() => {
    repo = makeTmp();
    adapter = new ClineAdapter();
  });

  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it('creates .clinerules when file is absent', async () => {
    const result = await adapter.install(repo);
    const rulesPath = path.join(repo, '.clinerules');
    expect(result.ok).toBe(true);
    expect(fs.existsSync(rulesPath)).toBe(true);
    expect(hasBlock(fs.readFileSync(rulesPath, 'utf8'))).toBe(true);
  });

  it('appends block to existing .clinerules content', async () => {
    const rulesPath = path.join(repo, '.clinerules');
    fs.writeFileSync(rulesPath, '# My custom rules\n\nDo the thing.', 'utf8');
    await adapter.install(repo);
    const content = fs.readFileSync(rulesPath, 'utf8');
    expect(content).toContain('Do the thing.');
    expect(hasBlock(content)).toBe(true);
  });

  it('isInstalled returns false when .clinerules absent', async () => {
    expect(await adapter.isInstalled(repo)).toBe(false);
  });

  it('isInstalled returns true after install', async () => {
    await adapter.install(repo);
    expect(await adapter.isInstalled(repo)).toBe(true);
  });

  it('install is idempotent — exactly one block after double install', async () => {
    await adapter.install(repo);
    await adapter.install(repo);
    const content = fs.readFileSync(path.join(repo, '.clinerules'), 'utf8');
    const count = (content.match(/<!-- contextforge:ucmp:start -->/g) ?? []).length;
    expect(count).toBe(1);
  });

  it('uninstall removes block and deletes file if now empty', async () => {
    await adapter.install(repo);
    await adapter.uninstall(repo);
    expect(fs.existsSync(path.join(repo, '.clinerules'))).toBe(false);
  });

  it('uninstall preserves pre-existing content outside the block', async () => {
    const rulesPath = path.join(repo, '.clinerules');
    fs.writeFileSync(rulesPath, '# Pre-existing rule\n\nKeep this.', 'utf8');
    await adapter.install(repo);
    await adapter.uninstall(repo);
    expect(fs.existsSync(rulesPath)).toBe(true);
    const content = fs.readFileSync(rulesPath, 'utf8');
    expect(content).toContain('Keep this.');
    expect(hasBlock(content)).toBe(false);
  });
});

// ─── ContinueAdapter ─────────────────────────────────────────────────────────

describe('ContinueAdapter', () => {
  let repo: string;
  let configDir: string;
  let configPath: string;
  let adapter: ContinueAdapter;

  beforeEach(() => {
    repo = makeTmp();
    configDir = makeTmp();
    configPath = path.join(configDir, 'config.json');
    adapter = new ContinueAdapter(configPath);
  });

  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true });
    fs.rmSync(configDir, { recursive: true, force: true });
  });

  it('creates config.json when file is absent', async () => {
    const result = await adapter.install(repo);
    expect(result.ok).toBe(true);
    expect(fs.existsSync(configPath)).toBe(true);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
    expect(typeof config['systemMessage']).toBe('string');
    expect(hasBlock(config['systemMessage'] as string)).toBe(true);
  });

  it('adds systemMessage to existing config that has none', async () => {
    fs.writeFileSync(configPath, JSON.stringify({ models: [] }, null, 2), 'utf8');
    await adapter.install(repo);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
    expect(hasBlock(config['systemMessage'] as string)).toBe(true);
    expect(Array.isArray(config['models'])).toBe(true);
  });

  it('appends block to existing systemMessage', async () => {
    const existing = 'You are a helpful assistant.';
    fs.writeFileSync(configPath, JSON.stringify({ systemMessage: existing }, null, 2), 'utf8');
    await adapter.install(repo);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
    const msg = config['systemMessage'] as string;
    expect(msg).toContain('You are a helpful assistant.');
    expect(hasBlock(msg)).toBe(true);
  });

  it('isInstalled returns false when config absent', async () => {
    expect(await adapter.isInstalled(repo)).toBe(false);
  });

  it('isInstalled returns true after install', async () => {
    await adapter.install(repo);
    expect(await adapter.isInstalled(repo)).toBe(true);
  });

  it('install is idempotent — exactly one block after double install', async () => {
    await adapter.install(repo);
    await adapter.install(repo);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
    const msg = config['systemMessage'] as string;
    const count = (msg.match(/<!-- contextforge:ucmp:start -->/g) ?? []).length;
    expect(count).toBe(1);
  });

  it('uninstall removes block and deletes systemMessage key if now empty', async () => {
    await adapter.install(repo);
    await adapter.uninstall(repo);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
    expect('systemMessage' in config).toBe(false);
  });

  it('uninstall preserves pre-existing systemMessage text outside the block', async () => {
    const existing = 'You are a helpful assistant.';
    fs.writeFileSync(configPath, JSON.stringify({ systemMessage: existing }, null, 2), 'utf8');
    await adapter.install(repo);
    await adapter.uninstall(repo);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
    expect(config['systemMessage']).toContain('You are a helpful assistant.');
    expect(hasBlock(config['systemMessage'] as string)).toBe(false);
  });
});
