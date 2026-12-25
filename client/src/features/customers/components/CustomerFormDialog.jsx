// Customer banane ya edit karne ka dialog. customer = null to naya, warna wohi customer edit hota hai.
// Fields aur rules Supplier/Customer dono ke ek jaise hain (components/common/ContactFields.jsx).
// Form alag component mein hai jo dialog khulte hi naya ban-ta hai, isliye har dafa saaf form milta hai.

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCreateCustomerMutation, useUpdateCustomerMutation } from '../../../api/customerApi.js';
import { applyFormError } from '../../../api/helpers.js';
import ContactFields, {
  CONTACT_FIELDS,
  contactDefaults,
  contactSchema,
} from '../../../components/common/ContactFields.jsx';
import Button from '../../../components/ui/Button.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { toPayload } from '../../../lib/forms.js';

function CustomerForm({ customer, onClose }) {
  const isEdit = Boolean(customer);
  const [createCustomer, { isLoading: isCreating }] = useCreateCustomerMutation();
  const [updateCustomer, { isLoading: isUpdating }] = useUpdateCustomerMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: contactDefaults(customer) });

  const onSubmit = async (values) => {
    setFormError('');
    const payload = toPayload(values, { isEdit });
    try {
      if (isEdit) await updateCustomer({ id: customer._id, ...payload }).unwrap();
      else await createCustomer(payload).unwrap();
      toast.success(isEdit ? 'Customer updated' : 'Customer created');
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
          {isEdit ? 'Save changes' : 'Create customer'}
        </Button>
      </div>
    </form>
  );
}

export default function CustomerFormDialog({ open, onClose, customer = null }) {
  return (
    <Modal open={open} onClose={onClose} title={customer ? 'Edit customer' : 'New customer'}>
      <CustomerForm customer={customer} onClose={onClose} />
    </Modal>
  );
}
