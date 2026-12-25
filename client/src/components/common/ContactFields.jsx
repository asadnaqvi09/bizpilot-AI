// Supplier aur Customer ki form fields bilkul ek jaisi hain (name, phone, email, address), isliye ek jagah:
// contactSchema (zod rules, server jaise) aur ContactFields (inputs). Dono dialogs yehi use karte hain.

import { z } from 'zod';
import Input from '../ui/Input.jsx';

// Server ke rules: name 1-160, email sahi format (khali ho sakti hai), phone max 40, address max 500
export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(160, 'Name is too long'),
  phone: z.string().trim().max(40, 'Phone is too long'),
  email: z.union([z.email('Enter a valid email address'), z.literal('')]),
  address: z.string().trim().max(500, 'Address is too long'),
});

// Form ke fields (server ke field names). applyFormError ko batane ke liye.
export const CONTACT_FIELDS = ['name', 'phone', 'email', 'address'];

export function contactDefaults(record) {
  return {
    name: record?.name ?? '',
    phone: record?.phone ?? '',
    email: record?.email ?? '',
    address: record?.address ?? '',
  };
}

export default function ContactFields({ register, errors }) {
  return (
    <>
      <Input label="Name" required autoFocus error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
      </div>
      <Input label="Address" multiline error={errors.address?.message} {...register('address')} />
    </>
  );
}
