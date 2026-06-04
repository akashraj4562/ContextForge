-- ContextForge Dashboard — Supabase schema
-- Run in the Supabase SQL editor: https://app.supabase.com → SQL Editor

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── sessions ────────────────────────────────────────────────────────────────
-- One row per session push. The CLI upserts on session_id so a long-running
-- session accumulates updates rather than duplicating rows.

CREATE TABLE IF NOT EXISTS sessions (
  id               uuid        DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id       text        UNIQUE NOT NULL,
  repo_id          text        NOT NULL,
  repo_name        text        NOT NULL,
  user_email       text,
  device           text,
  branch           text        NOT NULL DEFAULT 'unknown',
  active_tool      text        NOT NULL,
  prior_tool       text,
  intent           text,
  next_intended_step text,
  handoff_summary  text,
  decisions_count  int         NOT NULL DEFAULT 0,
  files_touched_count int      NOT NULL DEFAULT 0,
  open_threads_count  int      NOT NULL DEFAULT 0,
  last_updated     timestamptz NOT NULL,
  started_at       timestamptz NOT NULL,
  raw              jsonb       NOT NULL DEFAULT '{}',
  pushed_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_pushed_at    ON sessions(pushed_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_repo_id      ON sessions(repo_id, pushed_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_user_email   ON sessions(user_email, pushed_at DESC);

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Authenticated dashboard users can read all sessions
CREATE POLICY "auth_read_sessions"
  ON sessions FOR SELECT
  TO authenticated
  USING (true);

-- Anon inserts allowed — repo_id acts as lightweight auth for CLI pushes.
-- Tighten in M5 with proper API keys.
CREATE POLICY "anon_insert_sessions"
  ON sessions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow upsert updates (CLI may re-push same session_id)
CREATE POLICY "anon_update_sessions"
  ON sessions FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
