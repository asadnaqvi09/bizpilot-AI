// Nayi purchase (maal aaya). Baen taraf product dhoondho, dayen taraf lines (quantity + cost), supplier (optional), notes, total.
//
// Flow:
//   1. Product par click -> line mein (dobara click = quantity +1). Cost pehle se product ke pichle cost se bhar jata hai; zaroorat ho to badlo.
//   2. "Receive stock" -> POST /purchases { supplierId?, items: [{ productId, quantity, unitCost (paisa) }], notes? }.
//      Server stock barhata hai aur product ka costPrice is purchase ke cost par update kar deta hai (last cost).
//   3. Kamyab to purchase ke detail page par; fail ho to error upar aur lines wesi hi rehti hain.
// Supplier ki list pehle 100 suppliers tak hai.

import { useMemo, useState } from 'react';
import { PackagePlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '../../../api/helpers.js';
import { useCreatePurchaseMutation } from '../../../api/purchaseApi.js';
import { useGetSuppliersQuery } from '../../../api/supplierApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Select from '../../../components/ui/Select.jsx';
import { formatPaisa, paisaToRupees, rupeesToPaisa } from '../../../lib/money.js';
import { parseQuantity } from '../../sales/components/CartLines.jsx';
import ProductPicker from '../../sales/components/ProductPicker.jsx';
import PurchaseCartLines, { purchaseLineError } from '../components/PurchaseCartLines.jsx';

export default function NewPurchasePage() {
  const navigate = useNavigate();
  const [createPurchase, { isLoading }] = useCreatePurchaseMutation();
  const { data: supplierData } = useGetSuppliersQuery({ limit: 100 });
  const suppliers = supplierData?.items ?? [];

  const [lines, setLines] = useState([]); // [{ product, quantity: 'text', unitCost: 'rupees text' }]
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const cartQuantities = useMemo(
    () => new Map(lines.map((line) => [line.product._id, parseQuantity(line.quantity) ?? 0])),
    [lines],
  );

  const addProduct = (product) => {
    setFormError('');
    setLines((current) => {
      const existing = current.find((line) => line.product._id === product._id);
      if (!existing) {
        const lastCost = product.costPrice ? String(paisaToRupees(product.costPrice)) : '';
        return [...current, { product, quantity: '1', unitCost: lastCost }];
      }
      const next = (parseQuantity(existing.quantity) ?? 0) + 1;
      return current.map((line) => (line.product._id === product._id ? { ...line, quantity: String(next) } : line));
    });
  };
  const changeLine = (productId, changes) =>
    setLines((current) => current.map((line) => (line.product._id === productId ? { ...line, ...changes } : line)));
  const removeLine = (productId) => setLines((current) => current.filter((line) => line.product._id !== productId));

  const hasErrors = lines.some((line) => purchaseLineError(line));
  const total = lines.reduce((sum, line) => {
    const quantity = parseQuantity(line.quantity);
    const cost = rupeesToPaisa(line.unitCost);
    return quantity === null || cost === null ? sum : sum + cost * quantity;
  }, 0);
  const canSubmit = lines.length > 0 && !hasErrors && !isLoading;

  const submit = async () => {
    setFormError('');
    const body = {
      items: lines.map((line) => ({
        productId: line.product._id,
        quantity: parseQuantity(line.quantity),
        unitCost: rupeesToPaisa(line.unitCost),
      })),
    };
    if (supplierId) body.supplierId = supplierId;
    if (notes.trim()) body.notes = notes.trim();
    try {
      const purchase = await createPurchase(body).unwrap();
      toast.success('Stock received');
      navigate(`/purchases/${purchase._id}`, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <>
      <PageHeader
        title="New purchase"
        description="Record stock you bought from a supplier. Stock goes up as soon as you save."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <ProductPicker onPick={addProduct} cartQuantities={cartQuantities} purchase />

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Items received</h2>
          {formError && (
            <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}
          <PurchaseCartLines lines={lines} onChange={changeLine} onRemove={removeLine} />

          <Select
            label="Supplier (optional)"
            value={supplierId}
            onChange={(event) => setSupplierId(event.target.value)}
          >
            <option value="">No supplier</option>
            {suppliers.map((supplier) => (
              <option key={supplier._id} value={supplier._id}>
                {supplier.name}
              </option>
            ))}
          </Select>
          <Input
            label="Notes (optional)"
            multiline
            maxLength={1000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <p className="text-xs text-slate-500">
            Each product&apos;s cost price will be updated to the cost you enter here.
          </p>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm text-slate-600">Total</span>
            <span className="text-xl font-semibold text-slate-900">{formatPaisa(total)}</span>
          </div>
          <Button className="w-full" icon={PackagePlus} loading={isLoading} disabled={!canSubmit} onClick={submit}>
            Receive stock
          </Button>
        </div>
      </div>
    </>
  );
}
