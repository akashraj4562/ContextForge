'use client';

import { useState } from 'react';
import type { ApiKey } from '@/lib/types';

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

type Props = { initialKeys: ApiKey[]; disabled?: boolean };

export default function ApiKeyManager({ initialKeys, disabled = false }: Props) {
  const [keys, setKeys] = useState<ApiKey[]>(initialKeys);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  async function createKey() {
    setCreating(true);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() || null }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as ApiKey & { raw_key: string };
      setNewRawKey(data.raw_key);
      setKeys((prev) => [{ id: data.id, key_prefix: data.key_prefix, name: data.name, created_at: data.created_at, last_used_at: null }, ...prev]);
      setName('');
    } finally {
      setCreating(false);
    }
  }

  async function revokeKey(id: string) {
    setRevoking(id);
    try {
      await fetch(`/api/keys/${id}`, { method: 'DELETE' });
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } finally {
      setRevoking(null);
    }
  }

  async function copyKey() {
    if (!newRawKey) return;
    await navigator.clipboard.writeText(newRawKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4">
      {/* New key reveal */}
      {newRawKey && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
          <p className="text-xs font-semibold text-amber-800 mb-2">
            Save this key — it won&apos;t be shown again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono bg-white border border-amber-200 rounded px-3 py-2 text-gray-800 break-all">
              {newRawKey}
            </code>
            <button
              onClick={copyKey}
              className="shrink-0 px-3 py-2 text-xs rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <button
            onClick={() => setNewRawKey(null)}
            className="mt-2 text-xs text-amber-600 hover:text-amber-800"
          >
            I&apos;ve saved it — dismiss
          </button>
        </div>
      )}

      {/* Create form */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Key name (e.g. macbook-work)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !disabled && void createKey()}
          disabled={disabled}
          className="flex-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent disabled:opacity-50 disabled:bg-gray-50"
        />
        <button
          onClick={() => void createKey()}
          disabled={creating || disabled}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {creating ? 'Creating…' : 'Create key'}
        </button>
      </div>

      {/* Key list */}
      {keys.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4">No API keys yet.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {keys.map((key) => (
            <div key={key.id} className="flex items-center justify-between py-3">
              <div>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono text-gray-700">{key.key_prefix}…</code>
                  {key.name && <span className="text-xs text-gray-500">{key.name}</span>}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">
                  Created {relativeTime(key.created_at)}
                  {key.last_used_at && ` · Last used ${relativeTime(key.last_used_at)}`}
                </div>
              </div>
              <button
                onClick={() => void revokeKey(key.id)}
                disabled={revoking === key.id}
                className="text-xs text-red-500 hover:text-red-700 disabled:opacity-40 transition-colors"
              >
                {revoking === key.id ? 'Revoking…' : 'Revoke'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
