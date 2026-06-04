import type { Session } from '@/lib/types';

const TOOL_COLORS: Record<string, string> = {
  'claude-code':    'bg-orange-100 text-orange-700',
  'cursor':         'bg-blue-100 text-blue-700',
  'github-copilot': 'bg-gray-100 text-gray-700',
  'cline':          'bg-purple-100 text-purple-700',
  'continue':       'bg-green-100 text-green-700',
  'unknown':        'bg-gray-100 text-gray-500',
};

function toolBadge(tool: string | null) {
  const label = tool ?? 'unknown';
  const cls = TOOL_COLORS[label] ?? 'bg-gray-100 text-gray-500';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

type Props = { session: Session };

export default function SessionCard({ session }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:border-gray-300 transition-colors">
      {/* Top row: repo + branch */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-semibold text-gray-900 truncate">{session.repo_name}</span>
          <span className="text-xs text-gray-400 font-mono truncate">/{session.branch}</span>
        </div>
        <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
          {relativeTime(session.pushed_at)}
        </span>
      </div>

      {/* Tool handoff */}
      <div className="flex items-center gap-1.5 mb-3">
        {session.prior_tool && (
          <>
            {toolBadge(session.prior_tool)}
            <span className="text-gray-300 text-xs">→</span>
          </>
        )}
        {toolBadge(session.active_tool)}
        {session.user_email && (
          <span className="text-xs text-gray-400 ml-auto truncate">{session.user_email}</span>
        )}
      </div>

      {/* Intent */}
      {session.intent && (
        <p className="text-sm text-gray-700 mb-3 leading-snug">{session.intent}</p>
      )}

      {/* Handoff summary */}
      {session.handoff_summary && (
        <p className="text-xs text-gray-500 italic mb-3 border-l-2 border-gray-200 pl-2">
          {session.handoff_summary}
        </p>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-gray-400">
        {session.files_touched_count > 0 && (
          <span>{session.files_touched_count} file{session.files_touched_count !== 1 ? 's' : ''}</span>
        )}
        {session.decisions_count > 0 && (
          <span>{session.decisions_count} decision{session.decisions_count !== 1 ? 's' : ''}</span>
        )}
        {session.open_threads_count > 0 && (
          <span className="text-amber-500">
            {session.open_threads_count} open thread{session.open_threads_count !== 1 ? 's' : ''}
          </span>
        )}
      </div>
    </div>
  );
}
