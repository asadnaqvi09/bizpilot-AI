// Invoice review: AI ne jo padha wo yahan tumhare saamne hai. Har line ke liye product chuno, quantity aur cost theek karo,
// jo line nahi chahiye use hata do, phir "Create purchase" dabao. Us se pehle kuch save nahi hota.
// Purchase aam purchase ki tarah banti hai: stock badhta hai aur product ki cost price naye rate par aa jati hai.
// Server ka milaan (matchScore) sirf andaza hai: har product khud dekh kar confirm karo.

import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  useConvertInvoiceScanMutation,
  useDiscardInvoiceScanMutation,
  useGetInvoiceScanQuery,
} from '../../../api/invoiceApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Input from '../../../components/ui/Input.jsx';
import Select from '../../../components/ui/Select.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { cn } from '../../../lib/cn.js';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa, paisaToRupees, rupeesToPaisa } from '../../../lib/money.js';
import { formatDay } from '../../anomalies/describe.js';
import { STATUS } from '../status.js';

// Server ke scan se form ki shuruaati rows. Amounts bari unit ke text mein (input ke liye).
function initialRows(scan) {
  return scan.items.map((item) => ({
    description: item.description,
    productId: item.productId ?? '',
    matchScore: item.matchScore,
    quantity: String(item.quantity),
    unitCost: String(paisaToRupees(item.unitCost)),
    keep: true,
  }));
}

function ReviewForm({ scan }) {
  const navigate = useNavigate();
  const [convert, { isLoading: converting }] = useConvertInvoiceScanMutation();
  const [discard, { isLoading: discarding }] = useDiscardInvoiceScanMutation();
  const [rows, setRows] = useState(() => initialRows(scan));
  const [supplierId, setSupplierId] = useState(scan.supplierId ?? '');
  const [confirm, setConfirm] = useState(null); // 'convert' | 'discard' | null
  const { products, suppliers } = scan.lookups;

  const setRow = (index, patch) =>
    setRows((current) => current.map((row, position) => (position === index ? { ...row, ...patch } : row)));

  // Har kept row ka check aur final amounts (minor unit)
  const checked = useMemo(
    () =>
      rows.map((row) => {
        const quantity = Number(row.quantity);
        const unitCost = rupeesToPaisa(row.unitCost);
        const problem = !row.productId
          ? 'Choose a product'
          : !Number.isInteger(quantity) || quantity < 1 || quantity > 100000
            ? 'Quantity must be a whole number'
            : unitCost === null
              ? 'Enter a valid cost'
              : null;
        return { problem, quantity, unitCost, lineTotal: problem ? 0 : quantity * unitCost };
      }),
    [rows],
  );

  const kept = rows.map((row, index) => ({ row, check: checked[index], index })).filter(({ row }) => row.keep);
  const hasProblem = kept.some(({ check }) => check.problem);
  const total = kept.reduce((sum, { check }) => sum + check.lineTotal, 0);
  const canCreate = kept.length > 0 && !hasProblem;
  const totalDiffers =
    scan.extractedTotal !== null && Math.abs(total - scan.extractedTotal) > Math.max(100, scan.extractedTotal * 0.02);

  async function onConvert() {
    try {
      const result = await convert({
        id: scan.id,
        ...(supplierId ? { supplierId } : {}),
        items: kept.map(({ row, check }) => ({
          productId: row.productId,
          quantity: check.quantity,
          unitCost: check.unitCost,
        })),
      }).unwrap();
      toast.success('Purchase created and stock updated.');
      navigate(`/purchases/${result.purchaseId}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setConfirm(null);
    }
  }

  async function onDiscard() {
    try {
      await discard(scan.id).unwrap();
      toast.success('Scan discarded.');
      navigate('/invoices');
    } catch (error) {
      toast.error(getErrorMessage(error));
      setConfirm(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Invoice par kya likha tha */}
      <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-500">Supplier on invoice</p>
          <p className="text-sm font-medium text-slate-900">{scan.supplierName || '—'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Invoice number</p>
          <p className="text-sm font-medium text-slate-900">{scan.invoiceNumber || '—'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Invoice date</p>
          <p className="text-sm font-medium text-slate-900">{scan.invoiceDate ? formatDay(scan.invoiceDate) : '—'}</p>
        </div>
        <div className="sm:col-span-3">
          <Select label="Supplier for this purchase" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">No supplier</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.name}
              </option>
            ))}
          </Select>
        </div>
      </section>

      {scan.warnings.length > 0 && (
        <section className="rounded-xl border border-yellow-200 bg-yellow-50 p-4" aria-label="Warnings">
          <p className="mb-1 text-sm font-semibold text-yellow-900">Please check</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-yellow-900">
            {scan.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Lines */}
      <section className="space-y-3" aria-label="Invoice lines">
        {rows.map((row, index) => {
          const check = checked[index];
          return (
            <div
              key={index}
              className={cn(
                'rounded-xl border bg-white p-4',
                row.keep ? 'border-slate-200' : 'border-dashed opacity-60',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">On invoice</p>
                  <p className="text-sm font-medium break-words text-slate-900">{row.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRow(index, { keep: !row.keep })}
                  className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
                  aria-label={row.keep ? `Remove line ${index + 1}` : `Restore line ${index + 1}`}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  {row.keep ? 'Remove' : 'Restore'}
                </button>
              </div>

              {row.keep && (
                <div className="mt-3 grid items-start gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr]">
                  <div>
                    <Select
                      label="Product"
                      value={row.productId}
                      error={check.problem === 'Choose a product' ? check.problem : undefined}
                      onChange={(e) => setRow(index, { productId: e.target.value, matchScore: 1 })}
                    >
                      <option value="">Choose a product...</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} ({product.sku})
                        </option>
                      ))}
                    </Select>
                    {row.productId && row.matchScore > 0 && row.matchScore < 1 && (
                      <p className="mt-1 text-xs text-slate-500">
                        Suggested match ({Math.round(row.matchScore * 100)}%). Please confirm.
                      </p>
                    )}
                  </div>
                  <Input
                    label="Quantity"
                    inputMode="numeric"
                    value={row.quantity}
                    error={check.problem === 'Quantity must be a whole number' ? 'Whole number' : undefined}
                    onChange={(e) => setRow(index, { quantity: e.target.value })}
                  />
                  <Input
                    label="Cost each"
                    inputMode="decimal"
                    value={row.unitCost}
                    error={check.problem === 'Enter a valid cost' ? 'Invalid' : undefined}
                    onChange={(e) => setRow(index, { unitCost: e.target.value })}
                  />
                  <div className="sm:pt-7">
                    <p className="text-xs text-slate-500">Line total</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {check.problem ? '—' : formatPaisa(check.lineTotal)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Total aur buttons */}
      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Purchase total ({formatNumber(kept.length)} {kept.length === 1 ? 'line' : 'lines'})
          </p>
          <p className="text-xl font-semibold text-slate-900">{formatPaisa(total)}</p>
          {scan.extractedTotal !== null && (
            <p className={cn('text-xs', totalDiffers ? 'text-yellow-700' : 'text-slate-500')}>
              Total printed on invoice: {formatPaisa(scan.extractedTotal)}
              {totalDiffers && ' (different)'}
            </p>
          )}
        </div>
        <PermissionGate permission="invoice:write">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setConfirm('discard')}>
              Discard scan
            </Button>
            <Button disabled={!canCreate} onClick={() => setConfirm('convert')}>
              Create purchase
            </Button>
          </div>
        </PermissionGate>
      </section>

      <ConfirmDialog
        open={confirm === 'convert'}
        onClose={() => setConfirm(null)}
        onConfirm={onConvert}
        loading={converting}
        danger={false}
        title="Create purchase"
        message={`This will record a purchase of ${formatPaisa(total)} (${kept.length} ${kept.length === 1 ? 'line' : 'lines'}), add the quantities to stock and update product costs. Continue?`}
        confirmLabel="Create purchase"
      />
      <ConfirmDialog
        open={confirm === 'discard'}
        onClose={() => setConfirm(null)}
        onConfirm={onDiscard}
        loading={discarding}
        title="Discard scan"
        message="Nothing will be saved from this invoice. Continue?"
        confirmLabel="Discard"
      />
    </div>
  );
}

export default function InvoiceReviewPage() {
  const { id } = useParams();
  const { data: scan, error, isLoading, refetch } = useGetInvoiceScanQuery(id);
  const status = scan ? STATUS[scan.status] : null;

  return (
    <>
      <PageHeader
        title="Review invoice"
        description={scan?.fileName ?? 'Check what the AI read before saving.'}
        actions={
          <>
            {status && <Badge tone={status.tone}>{status.label}</Badge>}
            <Link to="/invoices">
              <Button variant="secondary">All scans</Button>
            </Link>
          </>
        }
      />

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner size={32} />
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load this scan"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      )}

      {scan && scan.status === 'review' && <ReviewForm key={scan.id} scan={scan} />}

      {scan && scan.status !== 'review' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title={STATUS[scan.status].label}
            description={
              scan.status === 'converted'
                ? 'A purchase was created from this invoice.'
                : scan.status === 'converting'
                  ? 'A purchase is being created. Refresh in a moment.'
                  : 'This scan was discarded. Nothing was saved.'
            }
            action={
              scan.purchaseId ? (
                <Link to={`/purchases/${scan.purchaseId}`}>
                  <Button>View purchase</Button>
                </Link>
              ) : undefined
            }
          />
        </div>
      )}
    </>
  );
}
