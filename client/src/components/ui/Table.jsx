// Data table. Columns batao, rows do, baqi ye sambhalta hai: loading spinner, khali hone par EmptyState, chhoti screen
// par side scroll.
//
// columns = [{ key: 'name', header: 'Name', render?: (row) => JSX, align?: 'right', className? }]
//   render na ho to row[key] dikhta hai. Amounts ke liye align: 'right' rakho.
// loading : pehli dafa data aa raha hai (spinner)
// fetching: data aa chuka hai magar naya aa raha hai (page badla) -> table halka dhundhla rehta hai
// onRowClick(row): row par click (detail page kholne ke liye)

import { cn } from '../../lib/cn.js';
import EmptyState from './EmptyState.jsx';
import Spinner from './Spinner.jsx';

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };

export default function Table({
  columns,
  rows = [],
  rowKey = (row) => row._id, // server records ki id `_id` hoti hai
  loading = false,
  fetching = false,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  onRowClick,
}) {
  if (loading) {
    return (
      <div className="flex justify-center rounded-xl border border-slate-200 bg-white py-16">
        <Spinner size={28} />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white">
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className={cn('w-full text-sm transition-opacity', fetching && 'opacity-60')}>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cn('px-4 py-3', ALIGN[column.align ?? 'left'])}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (event) => event.key === 'Enter' && onRowClick(row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              className={cn(onRowClick && 'cursor-pointer hover:bg-slate-50 focus:bg-slate-50 focus:outline-none')}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn('px-4 py-3 text-slate-700', ALIGN[column.align ?? 'left'], column.className)}
                >
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
