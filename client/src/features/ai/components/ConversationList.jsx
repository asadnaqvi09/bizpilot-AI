// Purani chats ki list (left). Naya chat button, chat kholna, aur har chat ke saath delete icon.
// `disabled`: jawab aa raha ho to chat badalna band, taake jawab ghalat chat mein na chala jaye.

import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { cn } from '../../../lib/cn.js';
import { formatDate } from '../../../lib/format.js';

export default function ConversationList({ items, loading, activeId, disabled, onSelect, onNew, onDelete }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 p-3">
        <Button variant="secondary" size="sm" icon={Plus} className="w-full" onClick={onNew} disabled={disabled}>
          New chat
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-slate-400">Your chats will appear here.</p>
        ) : (
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.id} className="group relative">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    'flex w-full items-start gap-2 rounded-lg px-2 py-2 pr-8 text-left text-sm transition-colors disabled:opacity-60',
                    item.id === activeId ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100',
                  )}
                >
                  <MessageSquare size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="line-clamp-2 block font-medium break-words">{item.title}</span>
                    <span className="block text-xs text-slate-400">{formatDate(item.lastMessageAt)}</span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onDelete(item)}
                  aria-label={`Delete chat ${item.title}`}
                  className="absolute top-2 right-1 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-red-600 disabled:opacity-60"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
