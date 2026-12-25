// Product banane ya edit karne ka dialog. product = null to naya, warna wohi product edit hota hai.
//
// Dhyan dene wali baatein:
//   - Prices form mein RUPEES likhte hain, server ko PAISA (integer) jata hai (rupeesToPaisa).
//   - Stock yahan nahi badalta. Server ka rule: stock sirf Purchase, Sale ya Inventory adjustment se badalta hai.
//   - Category "None" ho to: naya product mein field bheji hi nahi jati, edit mein null jata hai (category hata do).
//   - SKU server par UPPERCASE ho jata hai; duplicate SKU par server ka error form ke upar dikhta hai.
// Form alag component (ProductForm) mein hai jo dialog khulte hi naya ban-ta hai, isliye har dafa saaf form milta hai.

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCreateProductMutation, useUpdateProductMutation } from '../../../api/productApi.js';
import { applyFormError } from '../../../api/helpers.js';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import Select from '../../../components/ui/Select.jsx';
import { paisaToRupees, rupeesToPaisa } from '../../../lib/money.js';

// Price ka text: khali (sirf optional field mein) ya 0 se bara/barabar number
const priceText = (label, { required }) =>
  z.string().refine((value) => (value.trim() === '' ? !required : rupeesToPaisa(value) !== null), {
    message: required ? `${label} is required and must be a number` : `${label} must be a number`,
  });

const productSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(160, 'Name is too long'),
  sku: z.string().trim().min(1, 'SKU is required').max(60, 'SKU is too long'),
  categoryId: z.string(),
  unitPrice: priceText('Selling price', { required: true }),
  costPrice: priceText('Cost price', { required: false }),
  lowStockThreshold: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+$/.test(value), 'Use a whole number, 0 or more'),
  description: z.string().trim().max(1000, 'Description is too long'),
  isActive: z.boolean(),
});

const FIELDS = ['name', 'sku', 'categoryId', 'unitPrice', 'costPrice', 'lowStockThreshold', 'description', 'isActive'];

function defaultsFor(product) {
  return {
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    categoryId: product?.categoryId ?? '',
    unitPrice: product ? String(paisaToRupees(product.unitPrice)) : '',
    costPrice: product && product.costPrice ? String(paisaToRupees(product.costPrice)) : '',
    lowStockThreshold: product ? String(product.lowStockThreshold ?? 0) : '0',
    description: product?.description ?? '',
    isActive: product?.isActive ?? true,
  };
}

// Form ki values -> server ka payload (paisa, null/omit rules). Server ka schema strict hai: koi extra field nahi.
function buildPayload(values, isEdit) {
  const payload = {
    name: values.name.trim(),
    sku: values.sku.trim(),
    unitPrice: rupeesToPaisa(values.unitPrice),
    lowStockThreshold: values.lowStockThreshold.trim() === '' ? 0 : Number(values.lowStockThreshold),
    isActive: values.isActive,
  };
  if (values.categoryId) payload.categoryId = values.categoryId;
  else if (isEdit) payload.categoryId = null;

  if (values.costPrice.trim() !== '') payload.costPrice = rupeesToPaisa(values.costPrice);
  else if (isEdit) payload.costPrice = 0;

  if (values.description.trim() !== '' || isEdit) payload.description = values.description.trim();
  return payload;
}

function ProductForm({ product, categories, onClose }) {
  const isEdit = Boolean(product);
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(productSchema), defaultValues: defaultsFor(product) });

  const onSubmit = async (values) => {
    setFormError('');
    const payload = buildPayload(values, isEdit);
    try {
      if (isEdit) await updateProduct({ id: product._id, ...payload }).unwrap();
      else await createProduct(payload).unwrap();
      toast.success(isEdit ? 'Product updated' : 'Product created');
      onClose();
    } catch (error) {
      applyFormError(error, { fields: FIELDS, setError, setFormError });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </div>
      )}
      <Input label="Name" required autoFocus error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="SKU"
          required
          hint="Unique code. Saved in capital letters."
          error={errors.sku?.message}
          {...register('sku')}
        />
        <Select label="Category" error={errors.categoryId?.message} {...register('categoryId')}>
          <option value="">None</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Selling price (Rs)"
          required
          inputMode="decimal"
          error={errors.unitPrice?.message}
          {...register('unitPrice')}
        />
        <Input
          label="Cost price (Rs)"
          inputMode="decimal"
          error={errors.costPrice?.message}
          {...register('costPrice')}
        />
      </div>
      <Input
        label="Low stock alert level"
        inputMode="numeric"
        hint="Product is marked low when stock is at or below this number."
        error={errors.lowStockThreshold?.message}
        {...register('lowStockThreshold')}
      />
      <Input label="Description" multiline error={errors.description?.message} {...register('description')} />
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          {...register('isActive')}
        />
        Active (available for sale)
      </label>
      {!isEdit && (
        <p className="text-sm text-slate-500">Stock starts at 0. Add stock through a purchase or a stock adjustment.</p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={isCreating || isUpdating}>
          Cancel
        </Button>
        <Button type="submit" loading={isCreating || isUpdating}>
          {isEdit ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  );
}

export default function ProductFormDialog({ open, onClose, product = null, categories = [] }) {
  return (
    <Modal open={open} onClose={onClose} title={product ? 'Edit product' : 'New product'} size="lg">
      <ProductForm product={product} categories={categories} onClose={onClose} />
    </Modal>
  );
}
