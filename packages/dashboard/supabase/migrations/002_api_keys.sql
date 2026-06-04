-- Migration 002: API keys + org_name on sessions
-- Run after schema.sql (001).

-- ─── api_keys ────────────────────────────────────────────────────────────────
-- One row per issued key. The raw key is NEVER stored — only its SHA-256 hash.

CREATE TABLE IF NOT EXISTS api_keys (
  id           uuid        DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key_hash     text        NOT NULL UNIQUE,  -- SHA-256(raw_key) hex
  key_prefix   text        NOT NULL,         -- first 12 chars of raw key, for UI display
  name         text,                         -- human label, e.g. "macbook-work"
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at   timestamptz
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user_id
  ON api_keys(user_id)
  WHERE revoked_at IS NULL;

ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- Only the owning user can read/manage their keys
CREATE POLICY "users_own_keys"
  ON api_keys
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ─── sessions: add org_name + api_key_id ─────────────────────────────────────

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS org_name   text;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS api_key_id uuid REFERENCES api_keys(id);

CREATE INDEX IF NOT EXISTS idx_sessions_org_name
  ON sessions(org_name, pushed_at DESC);
