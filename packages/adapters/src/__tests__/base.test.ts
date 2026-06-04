import { describe, it, expect } from 'vitest';
import {
  UCMP_MARKER_START,
  UCMP_MARKER_END,
  hasBlock,
  removeBlock,
  upsertBlock,
  wrapBlock,
} from '../base.js';

const BLOCK_CONTENT = 'Read `.contextforge/session.md` before starting work.';

describe('hasBlock', () => {
  it('returns false for empty string', () => {
    expect(hasBlock('')).toBe(false);
  });

  it('returns false when no marker present', () => {
    expect(hasBlock('# My file\n\nSome content.')).toBe(false);
  });

  it('returns true when start marker is present', () => {
    expect(hasBlock(`${UCMP_MARKER_START}\ncontent\n${UCMP_MARKER_END}`)).toBe(true);
  });
});

describe('wrapBlock', () => {
  it('wraps content with start and end markers', () => {
    const wrapped = wrapBlock(BLOCK_CONTENT);
    expect(wrapped.startsWith(UCMP_MARKER_START)).toBe(true);
    expect(wrapped.endsWith(UCMP_MARKER_END)).toBe(true);
    expect(wrapped).toContain(BLOCK_CONTENT);
  });
});

describe('removeBlock', () => {
  it('is a no-op when no block present', () => {
    const original = '# Existing content\n\nHello.';
    expect(removeBlock(original)).toBe(original);
  });

  it('removes the entire marker block from the middle of a file', () => {
    const before = '# My CLAUDE.md\n\nExisting content.';
    const withBlock = `${before}\n\n${wrapBlock(BLOCK_CONTENT)}`;
    const result = removeBlock(withBlock);
    expect(result).not.toContain(UCMP_MARKER_START);
    expect(result).not.toContain(UCMP_MARKER_END);
    expect(result).not.toContain(BLOCK_CONTENT);
    expect(result).toContain('Existing content.');
  });

  it('removes a block that is the only content', () => {
    const only = wrapBlock(BLOCK_CONTENT);
    const result = removeBlock(only);
    expect(result).toBe('');
  });
});

describe('upsertBlock — insert', () => {
  it('appends block to empty file', () => {
    const result = upsertBlock('', BLOCK_CONTENT);
    expect(hasBlock(result)).toBe(true);
    expect(result).toContain(BLOCK_CONTENT);
  });

  it('appends block after existing content', () => {
    const existing = '# CLAUDE.md\n\nDo the thing.';
    const result = upsertBlock(existing, BLOCK_CONTENT);
    expect(result).toContain('Do the thing.');
    expect(hasBlock(result)).toBe(true);
    // Existing content precedes the block
    expect(result.indexOf('Do the thing.')).toBeLessThan(result.indexOf(UCMP_MARKER_START));
  });
});

describe('upsertBlock — idempotency', () => {
  it('calling upsertBlock twice does not duplicate the block', () => {
    const base = '# CLAUDE.md\n\nExisting.';
    const once = upsertBlock(base, BLOCK_CONTENT);
    const twice = upsertBlock(once, BLOCK_CONTENT);
    // Exactly one start marker
    const count = (twice.match(new RegExp(UCMP_MARKER_START, 'g')) ?? []).length;
    expect(count).toBe(1);
  });

  it('upsert with updated content replaces the old block', () => {
    const base = '# CLAUDE.md';
    const v1 = upsertBlock(base, 'Version 1 instructions.');
    const v2 = upsertBlock(v1, 'Version 2 instructions.');
    expect(v2).not.toContain('Version 1 instructions.');
    expect(v2).toContain('Version 2 instructions.');
    const count = (v2.match(new RegExp(UCMP_MARKER_START, 'g')) ?? []).length;
    expect(count).toBe(1);
  });

  it('upsert on a file with only the block keeps the block and no duplicates', () => {
    const initial = upsertBlock('', BLOCK_CONTENT);
    const second = upsertBlock(initial, BLOCK_CONTENT);
    const count = (second.match(new RegExp(UCMP_MARKER_START, 'g')) ?? []).length;
    expect(count).toBe(1);
  });
});
