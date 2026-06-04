import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { STUB_USER } from '@/lib/stub-data';
import type { ApiKey } from '@/lib/types';
import Header from '@/components/Header';
import ApiKeyManager from './ApiKeyManager';

const STUB_MODE = process.env['STUB_MODE'] === 'true';

export default async function SettingsPage() {
  let user = STUB_USER;
  let keys: ApiKey[] = [];

  if (!STUB_MODE) {
    const supabase = await createClient();
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) redirect('/login');
    user = { email: authUser.email ?? '', name: authUser.user_metadata?.['name'] as string };

    const { data } = await supabase
      .from('api_keys')
      .select('id, key_prefix, name, created_at, last_used_at')
      .is('revoked_at', null)
      .order('created_at', { ascending: false });
    keys = (data as ApiKey[]) ?? [];
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} />
      {STUB_MODE && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs text-amber-700">
          Stub mode — API key operations are disabled. Connect Supabase to manage real keys.
        </div>
      )}
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Settings</h2>

        <section className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-800 mb-1">API Keys</h3>
          <p className="text-xs text-gray-500 mb-4">
            Used by <code className="font-mono bg-gray-100 px-1 rounded">contextforge push</code> to
            authenticate with the dashboard. Set{' '}
            <code className="font-mono bg-gray-100 px-1 rounded">CONTEXTFORGE_API_KEY</code> in your
            shell or pass <code className="font-mono bg-gray-100 px-1 rounded">--key</code>.
          </p>
          <ApiKeyManager initialKeys={keys} disabled={STUB_MODE} />
        </section>

        <section className="mt-6 bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Quick setup</h3>
          <ol className="space-y-3 text-sm text-gray-700">
            <li className="flex gap-3">
              <span className="shrink-0 w-5 h-5 rounded-full bg-gray-900 text-white text-xs flex items-center justify-center font-bold">1</span>
              <span>Install the CLI: <code className="font-mono bg-gray-100 px-1 rounded text-xs">npm install -g @contextforge/cli</code></span>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-5 h-5 rounded-full bg-gray-900 text-white text-xs flex items-center justify-center font-bold">2</span>
              <span>Initialize a repo: <code className="font-mono bg-gray-100 px-1 rounded text-xs">contextforge init</code></span>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-5 h-5 rounded-full bg-gray-900 text-white text-xs flex items-center justify-center font-bold">3</span>
              <span>Create an API key above, then: <code className="font-mono bg-gray-100 px-1 rounded text-xs">export CONTEXTFORGE_API_KEY=cf_...</code></span>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-5 h-5 rounded-full bg-gray-900 text-white text-xs flex items-center justify-center font-bold">4</span>
              <span>Push your first session: <code className="font-mono bg-gray-100 px-1 rounded text-xs">contextforge push</code></span>
            </li>
          </ol>
        </section>
      </main>
    </div>
  );
}
