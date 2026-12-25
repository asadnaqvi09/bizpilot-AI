// User banane ya edit karne ka dialog. user = null to naya, warna wohi user edit hota hai.
//
// Server ke rules jo yahan UI mein bhi laagu hain:
//   - Password kam az kam 12 akshar. Edit mein password khali chhoro to purana rehta hai; naya likho to us user ke sab devices se logout ho jate hain.
//   - Role: owner sirf register par banta hai. Admin role sirf owner de sakta hai, isliye admin ko sirf Manager/Staff milte hain.
//   - Apna role ya active status khud nahi badal sakte (isliye apni row par wo fields band hain).
//   - Email poori system mein unique hai; duplicate par server ka error email ke neeche dikhta hai.
//   - Edit mein sirf badli hui fields server ko jati hain.
// Form alag component mein hai jo dialog khulte hi naya ban-ta hai (purani values nahi bachti).

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { applyFormError } from '../../../api/helpers.js';
import { useCreateUserMutation, useUpdateUserMutation } from '../../../api/userApi.js';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import Select from '../../../components/ui/Select.jsx';
import { capitalize } from '../../../lib/format.js';

const base = {
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  email: z.email('Enter a valid email address'),
  role: z.string(),
  isActive: z.boolean(),
};
const createSchema = z.object({
  ...base,
  password: z.string().min(12, 'Password must be at least 12 characters').max(128, 'Password is too long'),
});
const editSchema = z.object({
  ...base,
  // khali = badalna nahi; likha ho to 12+ ho
  password: z
    .string()
    .max(128, 'Password is too long')
    .refine((v) => v === '' || v.length >= 12, 'Password must be at least 12 characters'),
});
const FIELDS = ['name', 'email', 'password', 'role', 'isActive'];

// Kaun kaun si roles dene ki ijazat hai
export function assignableRoles(actorRole) {
  return actorRole === 'owner' ? ['admin', 'manager', 'staff'] : ['manager', 'staff'];
}

function UserForm({ user, actor, onClose }) {
  const isEdit = Boolean(user);
  const isSelf = isEdit && user._id === actor?.id;
  const roles = assignableRoles(actor?.role);
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEdit ? editSchema : createSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      password: '',
      role: user?.role ?? 'staff',
      isActive: user?.isActive ?? true,
    },
  });

  const onSubmit = async (values) => {
    setFormError('');
    try {
      if (isEdit) {
        const changes = {};
        if (values.name.trim() !== user.name) changes.name = values.name.trim();
        if (values.email.trim().toLowerCase() !== user.email) changes.email = values.email.trim();
        if (!isSelf && values.role !== user.role) changes.role = values.role;
        if (!isSelf && values.isActive !== user.isActive) changes.isActive = values.isActive;
        if (values.password) changes.password = values.password;
        if (Object.keys(changes).length === 0) {
          onClose();
          return;
        }
        await updateUser({ id: user._id, ...changes }).unwrap();
        toast.success('User updated');
      } else {
        await createUser({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          role: values.role,
        }).unwrap();
        toast.success('User created');
      }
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
      <Input
        label="Email"
        type="email"
        required
        autoComplete="off"
        error={errors.email?.message}
        {...register('email')}
      />
      <Input
        label={isEdit ? 'New password' : 'Password'}
        type="password"
        required={!isEdit}
        autoComplete="new-password"
        hint={
          isEdit
            ? 'Leave empty to keep the current password. A new password signs the user out everywhere.'
            : 'At least 12 characters.'
        }
        error={errors.password?.message}
        {...register('password')}
      />
      <Select label="Role" disabled={isSelf} error={errors.role?.message} {...register('role')}>
        {/* edit mein user ka maujooda role hamesha list mein ho, chahe actor use de na sakta ho */}
        {[...new Set([...(isEdit ? [user.role] : []), ...roles])].map((role) => (
          <option key={role} value={role} disabled={!roles.includes(role)}>
            {capitalize(role)}
          </option>
        ))}
      </Select>
      {isSelf && <p className="-mt-2 text-xs text-slate-500">You cannot change your own role.</p>}
      {isEdit && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            disabled={isSelf}
            className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            {...register('isActive')}
          />
          Active (can sign in)
        </label>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={isCreating || isUpdating}>
          Cancel
        </Button>
        <Button type="submit" loading={isCreating || isUpdating}>
          {isEdit ? 'Save changes' : 'Create user'}
        </Button>
      </div>
    </form>
  );
}

export default function UserFormDialog({ open, onClose, user = null, actor }) {
  return (
    <Modal open={open} onClose={onClose} title={user ? 'Edit user' : 'New user'}>
      <UserForm user={user} actor={actor} onClose={onClose} />
    </Modal>
  );
}
