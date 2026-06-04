import crypto from 'node:crypto';

export type NewKey = {
  raw: string;    // shown once to the user, never stored
  hash: string;   // SHA-256 hex, stored in DB
  prefix: string; // first 12 chars, stored for display
};

// Format: cf_<40 random hex chars> = 43 chars total
export function generateKey(): NewKey {
  const raw = 'cf_' + crypto.randomBytes(20).toString('hex');
  const hash = hashKey(raw);
  const prefix = raw.slice(0, 12); // "cf_" + 9 hex = 12 chars
  return { raw, hash, prefix };
}

export function hashKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}
