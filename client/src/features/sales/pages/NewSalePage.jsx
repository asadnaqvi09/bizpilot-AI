// Nayi sale (cart). Baen taraf: product dhoondho aur cart mein daalo. Dayen taraf: cart, customer (optional), notes, total.
//
// Flow:
//   1. Product par click -> cart mein (dobara click = quantity +1, wohi line, duplicate line nahi banti).
//   2. Quantity badlo (stock se zyada nahi). Cart ka total yahan sirf andaza hai.
//   3. "Complete sale" -> POST /sales { customerId?, items: [{ productId, quantity }], notes? }.
//      Price client se NAHI jati; server DB se leta hai aur stock bhi wohi ghatata hai.
//   4. Kamyab to sale ke detail page par jate hain. Fail (jaise stock kisi aur sale se kam ho gaya) to error upar dikhta hai
//      aur cart wesa hi rehta hai taake user theek karke dobara try kare.
// Customer ki list pehle 100 customers tak hai (select box).

import { useMemo, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useGetCustomersQuery } from '../../../api/customerApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import { useCreateSaleMutation } from '../../../api/saleApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Select from '../../../components/ui/Select.jsx';
import { formatPaisa } from '../../../lib/money.js';
import CartLines, { lineError, parseQuantity } from '../components/CartLines.jsx';
import ProductPicker from '../components/ProductPicker.jsx';

export default function NewSalePage() {
  const navigate = useNavigate();
  const [createSale, { isLoading }] = useCreateSaleMutation();
  const { data: customerData } = useGetCustomersQuery({ limit: 100 });
  const customers = customerData?.items ?? [];

  const [lines, setLines] = useState([]); // [{ product, quantity: 'text' }]
  const [customerId, setCustomerId] = useState('');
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
      if (!existing) return [...current, { product, quantity: '1' }];
      const next = (parseQuantity(existing.quantity) ?? 0) + 1;
      return current.map((line) =>
        line.product._id === product._id ? { product, quantity: String(Math.min(next, product.stock)) } : line,
      );
    });
  };
  const changeQuantity = (productId, quantity) =>
    setLines((current) => current.map((line) => (line.product._id === productId ? { ...line, quantity } : line)));
  const removeLine = (productId) => setLines((current) => current.filter((line) => line.product._id !== productId));

  const hasErrors = lines.some((line) => lineError(line));
  const total = lines.reduce((sum, line) => sum + line.product.unitPrice * (parseQuantity(line.quantity) ?? 0), 0);
  const canSubmit = lines.length > 0 && !hasErrors && !isLoading;

  const submit = async () => {
    setFormError('');
    const body = {
      items: lines.map((line) => ({ productId: line.product._id, quantity: parseQuantity(line.quantity) })),
    };
    if (customerId) body.customerId = customerId;
    if (notes.trim()) body.notes = notes.trim();
    try {
      const sale = await createSale(body).unwrap();
      toast.success('Sale completed');
      navigate(`/sales/${sale._id}`, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <>
      <PageHeader title="New sale" description="Pick products, set quantities and complete the sale." />
      <div className="grid gap-6 lg:grid-cols-2">
        <ProductPicker onPick={addProduct} cartQuantities={cartQuantities} />

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Cart</h2>
          {formError && (
            <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}
          <CartLines lines={lines} onQuantityChange={changeQuantity} onRemove={removeLine} />

          <Select
            label="Customer (optional)"
            value={customerId}
            onChange={(event) => setCustomerId(event.target.value)}
          >
            <option value="">Walk-in customer</option>
            {customers.map((customer) => (
              <option key={customer._id} value={customer._id}>
                {customer.name}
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

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm text-slate-600">Total</span>
            <span className="text-xl font-semibold text-slate-900">{formatPaisa(total)}</span>
          </div>
          <Button className="w-full" icon={ShoppingCart} loading={isLoading} disabled={!canSubmit} onClick={submit}>
            Complete sale
          </Button>
        </div>
      </div>
    </>
  );
}
