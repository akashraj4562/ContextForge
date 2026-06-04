import { describe, it, expect } from 'vitest';
import { scaffoldContext, parseContext, serializeContext } from '../context.js';

describe('context round-trip', () => {
  it('scaffolds a valid CONTEXT.md', () => {
    const raw = scaffoldContext({
      repoId: '550e8400-e29b-41d4-a716-446655440000',
      repoName: 'acme/payments-svc',
      maintainer: 'akash@acme.com',
    });
    expect(raw).toContain('ucmp_version');
    expect(raw).toContain('## Purpose');
    expect(raw).toContain('## Architecture');
    expect(raw).toContain('## Patterns and Conventions');
    expect(raw).toContain('## Critical Constraints');
    expect(raw).toContain('## Owners');
  });

  it('parses a scaffolded CONTEXT.md without errors', () => {
    const raw = scaffoldContext({
      repoId: '550e8400-e29b-41d4-a716-446655440000',
      repoName: 'acme/payments-svc',
      maintainer: 'akash@acme.com',
    });
    const doc = parseContext(raw);
    expect(doc.frontmatter.repo_id).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(doc.frontmatter.repo_name).toBe('acme/payments-svc');
    expect(doc.frontmatter.maintainer).toBe('akash@acme.com');
  });

  it('round-trips purpose and architecture without data loss', () => {
    const raw = scaffoldContext({
      repoId: '550e8400-e29b-41d4-a716-446655440000',
      repoName: 'acme/payments-svc',
      maintainer: 'akash@acme.com',
    });
    const doc = parseContext(raw);
    doc.purpose = 'Payments service for Acme Marketplace. Owns Stripe Connect and payout scheduling.';
    doc.architecture = 'Go service, Postgres primary, Redis for idempotency keys.';

    const reserialized = serializeContext(doc);
    const reparsed = parseContext(reserialized);

    expect(reparsed.purpose).toContain('Stripe Connect');
    expect(reparsed.architecture).toContain('idempotency');
  });

  it('rejects invalid UUID in repo_id', () => {
    const raw = scaffoldContext({
      repoId: '550e8400-e29b-41d4-a716-446655440000',
      repoName: 'acme/payments-svc',
      maintainer: 'akash@acme.com',
    });
    const broken = raw.replace('550e8400-e29b-41d4-a716-446655440000', 'not-a-uuid');
    expect(() => parseContext(broken)).toThrow();
  });
});
