'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

type Props = {
  user: { email: string; name?: string };
};

export default function Header({ user }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gray-900 tracking-tight">ContextForge</span>
            <span className="text-xs text-gray-400 font-mono">UCMP 0.1</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link
              href="/"
              className={`text-xs font-medium transition-colors ${
                pathname === '/' ? 'text-gray-900' : 'text-gray-400 hover:text-gray-700'
              }`}
            >
              Timeline
            </Link>
            <Link
              href="/settings"
              className={`text-xs font-medium transition-colors ${
                pathname === '/settings' ? 'text-gray-900' : 'text-gray-400 hover:text-gray-700'
              }`}
            >
              Settings
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500 hidden sm:block">{user.email}</span>
          <button
            onClick={signOut}
            className="text-xs text-gray-400 hover:text-gray-700 transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
