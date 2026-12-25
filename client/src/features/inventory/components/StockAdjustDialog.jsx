// Stock ko haath se theek karne ka dialog (maal toota, ginti ghalat thi, wagera).
// product = jis ka stock badalna hai (null ho to dialog band). Server ko { productId, quantityChange, reason } jata hai:
//   "Add stock" par quantityChange +, "Remove stock" par -. Server 0 qabool nahi karta, aur stock se zyada ghatana 409 deta hai
//   (isliye yahan bhi pehle check kar lete hain). Dialog mein naya stock live dikhta hai.

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { getErrorMessage } from '../../../api/helpers.js';
import { useAdjustStockMutation } from '../../../api/inventoryApi.js';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import Select from '../../../components/ui/Select.jsx';
import { formatNumber } from '../../../lib/format.js';

function makeSchema(stock) {
  return z
    .object({
      direction: z.enum(['add', 'remove']),
      quantity: z
        .string()
        .trim()
        .regex(/^[1-9]\d{0,6}$/, 'Enter a whole number greater than 0'),
      reason: z.string().trim().min(1, 'Reason is required').max(200, 'Reason is too long'),
    })
    .refine((v) => v.direction === 'add' || !/^\d+$/.test(v.quantity) || Number(v.quantity) <= stock, {
      path: ['quantity'],
      message: `Only ${stock} in stock, you cannot remove more`,
    });
}

function AdjustForm({ product, onClose }) {
  const [adjustStock, { isLoading }] = useAdjustStockMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(makeSchema(product.stock)),
    defaultValues: { direction: 'add', quantity: '', reason: '' },
  });

  const direction = useWatch({ control, name: 'direction' });
  const quantity = useWatch({ control, name: 'quantity' });
  const change = /^\d+$/.test(quantity ?? '') ? Number(quantity) * (direction === 'remove' ? -1 : 1) : null;
  const preview = change === null ? null : product.stock + change;

  const onSubmit = async (values) => {
    setFormError('');
    const quantityChange = Number(values.quantity) * (values.direction === 'remove' ? -1 : 1);
    try {
      await adjustStock({ productId: product._id, quantityChange, reason: values.reason.trim() }).unwrap();
      toast.success('Stock updated');
      onClose();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </div>
      )}
      <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <div className="font-medium text-slate-900">{product.name}</div>
        <div className="text-slate-500">
          {product.sku} · Current stock: {formatNumber(product.stock)}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Action" {...register('direction')}>
          <option value="add">Add stock</option>
          <option value="remove">Remove stock</option>
        </Select>
        <Input
          label="Quantity"
          required
          autoFocus
          inputMode="numeric"
          error={errors.quantity?.message}
          {...register('quantity')}
        />
      </div>
      <Input
        label="Reason"
        required
        hint="For example: damaged, counting mistake, opening stock."
        error={errors.reason?.message}
        {...register('reason')}
      />
      {preview !== null && (
        <p className="text-sm text-slate-600">
          New stock will be <span className="font-semibold">{formatNumber(preview)}</span>
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" loading={isLoading}>
          Update stock
        </Button>
      </div>
    </form>
  );
}

export default function StockAdjustDialog({ open, onClose, product }) {
  return (
    <Modal open={open && Boolean(product)} onClose={onClose} title="Adjust stock">
      {product && <AdjustForm product={product} onClose={onClose} />}
    </Modal>
  );
}
