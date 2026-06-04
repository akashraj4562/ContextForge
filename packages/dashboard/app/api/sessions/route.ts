import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { hashKey } from '@/lib/api-keys';
import type { PushPayload } from '@/lib/types';

// Simple in-memory rate limiter: 60 pushes per IP per minute
const _rateLimit = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = _rateLimit.get(ip);
  if (!entry || now > entry.resetAt) {
    _rateLimit.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  // Require API key — unauthenticated writes not accepted
  const rawKey = request.headers.get('X-CF-Key');
  if (!rawKey) {
    return NextResponse.json(
      { error: 'X-CF-Key header required. Create an API key at the dashboard Settings page.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const payload = body as Partial<PushPayload>;

  if (!payload.session_id || !payload.repo_id || !payload.repo_name || !payload.active_tool) {
    return NextResponse.json(
      { error: 'Missing required fields: session_id, repo_id, repo_name, active_tool' },
      { status: 400 }
    );
  }

  const supabase = createServiceClient();

  // Validate API key
  let apiKeyId: string | null = null;
  const hash = hashKey(rawKey);
  const { data: keyRecord } = await supabase
    .from('api_keys')
    .select('id')
    .eq('key_hash', hash)
    .is('revoked_at', null)
    .single();

  if (!keyRecord) {
    return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 });
  }

  apiKeyId = (keyRecord as { id: string }).id;
  // Update last_used_at without blocking the response
  void supabase
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', apiKeyId);

  const row = {
    session_id:          payload.session_id,
    repo_id:             payload.repo_id,
    repo_name:           payload.repo_name,
    user_email:          payload.user_email ?? null,
    device:              payload.device ?? null,
    branch:              payload.branch ?? 'unknown',
    active_tool:         payload.active_tool,
    prior_tool:          payload.prior_tool ?? null,
    intent:              payload.intent ?? null,
    next_intended_step:  payload.next_intended_step ?? null,
    handoff_summary:     payload.handoff_summary ?? null,
    decisions_count:     payload.decisions_count ?? 0,
    files_touched_count: payload.files_touched_count ?? 0,
    open_threads_count:  payload.open_threads_count ?? 0,
    last_updated:        payload.last_updated ?? new Date().toISOString(),
    started_at:          payload.started_at ?? new Date().toISOString(),
    org_name:            payload.org_name ?? null,
    raw:                 payload.raw ?? {},
    api_key_id:          apiKeyId,
  };

  const { data, error } = await supabase
    .from('sessions')
    .upsert(row, { onConflict: 'session_id' })
    .select('id')
    .single();

  if (error) {
    console.error('[api/sessions] Supabase error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id: (data as { id: string }).id }, { status: 200 });
}
