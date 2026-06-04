import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateKey } from '@/lib/api-keys';

// POST /api/keys — create a new API key for the authenticated user
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let name: string | undefined;
  try {
    const body = await request.json() as { name?: string };
    name = body.name ?? undefined;
  } catch {
    // name is optional
  }

  const { raw, hash, prefix } = generateKey();

  const { data, error } = await supabase
    .from('api_keys')
    .insert({ user_id: user.id, key_hash: hash, key_prefix: prefix, name: name ?? null })
    .select('id, key_prefix, name, created_at')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Return the raw key ONCE — it is never retrievable again
  return NextResponse.json({ ...data, raw_key: raw }, { status: 201 });
}

// GET /api/keys — list non-revoked keys for the authenticated user
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('api_keys')
    .select('id, key_prefix, name, created_at, last_used_at')
    .is('revoked_at', null)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
