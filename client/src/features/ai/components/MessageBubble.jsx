// Chat ka ek message. User ka dayen (neela), AI ka bayen (safed).
// Text hamesha plain text ki tarah dikhta hai (HTML nahi), taake document ya data mein chhupa code screen par na chale.
// AI ke message ke neeche chhote labels: jawab banane mein kaun sa data (Sales, Documents ...) use hua.

import Badge from '../../../components/ui/Badge.jsx';
import { cn } from '../../../lib/cn.js';
import { formatDateTime } from '../../../lib/format.js';
import { toolLabel } from '../toolLabels.js';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const sources = [...new Set((message.toolsUsed ?? []).map(toolLabel))];

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm',
          isUser ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-slate-50 text-slate-800',
        )}
      >
        <p className="break-words whitespace-pre-wrap">{message.content}</p>

        {!isUser && sources.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <span className="text-xs text-slate-400">Used:</span>
            {sources.map((label) => (
              <Badge key={label} tone={label === 'Documents' ? 'blue' : 'gray'}>
                {label}
              </Badge>
            ))}
          </div>
        )}

        <p className={cn('mt-1 text-[11px]', isUser ? 'text-brand-100' : 'text-slate-400')}>
          {formatDateTime(message.createdAt)}
        </p>
      </div>
    </div>
  );
}
