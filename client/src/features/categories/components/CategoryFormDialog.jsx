// Category banane ya edit karne ka dialog. category = null to naya, warna wohi category edit hoti hai.
// Form alag component (CategoryForm) mein hai jo dialog khulte hi naya ban-ta hai, isliye har dafa saaf form milta hai
// (purani values ya purane errors nahi bachte).

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCreateCategoryMutation, useUpdateCategoryMutation } from '../../../api/categoryApi.js';
import { applyFormError } from '../../../api/helpers.js';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { toPayload } from '../../../lib/forms.js';

// Server ke rules: name 1-100, description max 500
const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  description: z.string().trim().max(500, 'Description is too long'),
});

const FIELDS = ['name', 'description'];

function CategoryForm({ category, onClose }) {
  const isEdit = Boolean(category);
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '' },
  });

  const onSubmit = async (values) => {
    setFormError('');
    const payload = toPayload(values, { isEdit });
    try {
      if (isEdit) await updateCategory({ id: category._id, ...payload }).unwrap();
      else await createCategory(payload).unwrap();
      toast.success(isEdit ? 'Category updated' : 'Category created');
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
      <Input label="Description" multiline error={errors.description?.message} {...register('description')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={isCreating || isUpdating}>
          Cancel
        </Button>
        <Button type="submit" loading={isCreating || isUpdating}>
          {isEdit ? 'Save changes' : 'Create category'}
        </Button>
      </div>
    </form>
  );
}

export default function CategoryFormDialog({ open, onClose, category = null }) {
  return (
    <Modal open={open} onClose={onClose} title={category ? 'Edit category' : 'New category'}>
      <CategoryForm category={category} onClose={onClose} />
    </Modal>
  );
}
