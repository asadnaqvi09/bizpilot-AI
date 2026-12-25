// Table ki har row ke dayen taraf Edit aur Delete ke chhote icon buttons.
// Sirf unko dikhte hain jin ke paas `permission` (jaise 'category:write') ho. `name` screen-reader ke liye hai.

import { Pencil, Trash2 } from 'lucide-react';
import PermissionGate from './PermissionGate.jsx';

const BUTTON = 'rounded-lg p-2 text-slate-500 hover:bg-slate-100';

export default function RowActions({ permission, name, onEdit, onDelete }) {
  return (
    <PermissionGate permission={permission}>
      <div className="flex justify-end gap-1">
        <button type="button" onClick={onEdit} aria-label={`Edit ${name}`} className={`${BUTTON} hover:text-brand-600`}>
          <Pencil size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${name}`}
          className={`${BUTTON} hover:text-red-600`}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
    </PermissionGate>
  );
}
