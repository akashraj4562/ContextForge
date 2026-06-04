export type Session = {
  id: string;
  session_id: string;
  repo_id: string;
  repo_name: string;
  user_email: string | null;
  device: string | null;
  branch: string;
  active_tool: string;
  prior_tool: string | null;
  intent: string | null;
  next_intended_step: string | null;
  handoff_summary: string | null;
  decisions_count: number;
  files_touched_count: number;
  open_threads_count: number;
  last_updated: string;
  started_at: string;
  org_name: string | null;
  api_key_id: string | null;
  raw: Record<string, unknown>;
  pushed_at: string;
};

export type PushPayload = Omit<Session, 'id' | 'pushed_at' | 'api_key_id'>;

export type ApiKey = {
  id: string;
  key_prefix: string;
  name: string | null;
  created_at: string;
  last_used_at: string | null;
};
