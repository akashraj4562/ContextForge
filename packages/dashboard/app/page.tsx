import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { STUB_SESSIONS, STUB_USER } from '@/lib/stub-data';
import type { Session } from '@/lib/types';
import Header from '@/components/Header';
import Timeline from '@/components/Timeline';

const STUB_MODE = process.env['STUB_MODE'] === 'true';

export default async function DashboardPage() {
  let user = STUB_USER;
  let sessions: Session[] = STUB_SESSIONS;

  if (!STUB_MODE) {
    const supabase = await createClient();
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) redirect('/login');
    user = { email: authUser.email ?? '', name: authUser.user_metadata?.['name'] as string };

    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .order('pushed_at', { ascending: false })
      .limit(50);

    if (error) console.error('[dashboard] Supabase fetch error:', error.message);
    sessions = (data as Session[]) ?? [];
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} />
      {STUB_MODE && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs text-amber-700">
          Stub mode — showing mock data. Connect Supabase to see real sessions.
        </div>
      )}
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Session Timeline</h2>
          <span className="text-xs text-gray-400">
            {sessions.length} sessions · updated via{' '}
            <code className="font-mono">contextforge push</code>
          </span>
        </div>
        <Timeline sessions={sessions} />
      </main>
    </div>
  );
}
