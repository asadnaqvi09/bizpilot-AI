// "Abhi kuch nahi hai" ka saaf message. Table khali ho ya search ka koi nateeja na ho to dikhta hai.
// action mein koi button de sakte ho (jaise "Add product").

import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500">
        <Icon size={24} aria-hidden="true" />
      </div>
      <h3 className="text-base font-medium text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
