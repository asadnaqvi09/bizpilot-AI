// Supplier banane ya edit karne ka dialog. supplier = null to naya, warna wohi supplier edit hota hai.
// Fields aur rules Supplier/Customer dono ke ek jaise hain (components/common/ContactFields.jsx).
// Form alag component mein hai jo dialog khulte hi naya ban-ta hai, isliye har dafa saaf form milta hai.

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCreateSupplierMutation, useUpdateSupplierMutation } from '../../../api/supplierApi.js';
import { applyFormError } from '../../../api/helpers.js';
import ContactFields, {
  CONTACT_FIELDS,
  contactDefaults,
  contactSchema,
} from '../../../components/common/ContactFields.jsx';
import Button from '../../../components/ui/Button.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { toPayload } from '../../../lib/forms.js';

function SupplierForm({ supplier, onClose }) {
  const isEdit = Boolean(supplier);
  const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: isUpdating }] = useUpdateSupplierMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: contactDefaults(supplier) });

  const onSubmit = async (values) => {
    setFormError('');
    const payload = toPayload(values, { isEdit });
    try {
      if (isEdit) await updateSupplier({ id: supplier._id, ...payload }).unwrap();
      else await createSupplier(payload).unwrap();
      toast.success(isEdit ? 'Supplier updated' : 'Supplier created');
      onClose();
    } catch (error) {
      applyFormError(error, { fields: CONTACT_FIELDS, setError, setFormError });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </div>
      )}
      <ContactFields register={register} errors={errors} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={isCreating || isUpdating}>
          Cancel
        </Button>
        <Button type="submit" loading={isCreating || isUpdating}>
          {isEdit ? 'Save changes' : 'Create supplier'}
        </Button>
      </div>
    </form>
  );
}

export default function SupplierFormDialog({ open, onClose, supplier = null }) {
  return (
    <Modal open={open} onClose={onClose} title={supplier ? 'Edit supplier' : 'New supplier'}>
      <SupplierForm supplier={supplier} onClose={onClose} />
    </Modal>
  );
}
