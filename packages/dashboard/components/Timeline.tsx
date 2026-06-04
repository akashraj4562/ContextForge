import type { Session } from '@/lib/types';
import SessionCard from './SessionCard';

type Props = { sessions: Session[] };

// Group sessions by org_name (null → "Personal")
function groupByOrg(sessions: Session[]): Map<string, Session[]> {
  const groups = new Map<string, Session[]>();
  for (const s of sessions) {
    const key = s.org_name ?? 'Personal';
    const existing = groups.get(key) ?? [];
    existing.push(s);
    groups.set(key, existing);
  }
  return groups;
}

export default function Timeline({ sessions }: Props) {
  if (sessions.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-sm font-semibold text-gray-700 mb-2">No sessions yet</p>
        <p className="text-sm text-gray-500 mb-6">
          Push your first session to see it appear here.
        </p>
        <div className="inline-block text-left bg-white border border-gray-200 rounded-xl p-5 text-xs font-mono text-gray-600 space-y-1.5">
          <p><span className="text-gray-400"># 1. Init a repo</span></p>
          <p>contextforge init</p>
          <p className="pt-1"><span className="text-gray-400"># 2. Set your API key (from Settings)</span></p>
          <p>export CONTEXTFORGE_API_KEY=cf_...</p>
          <p className="pt-1"><span className="text-gray-400"># 3. Push</span></p>
          <p>contextforge push</p>
        </div>
      </div>
    );
  }

  const groups = groupByOrg(sessions);
  const multiOrg = groups.size > 1;

  return (
    <div className="space-y-8">
      {Array.from(groups.entries()).map(([org, orgSessions]) => (
        <div key={org}>
          {multiOrg && (
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{org}</span>
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400">{orgSessions.length}</span>
            </div>
          )}
          <div className="space-y-3">
            {orgSessions.map((s) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
