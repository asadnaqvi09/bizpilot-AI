// Organization (business) ki settings: naam badalna. Sirf owner (organization:write) badal sakta hai; baqi roles sirf dekh sakte hain.
// Slug (business ka stable code) kabhi nahi badalta. Naam save hone par Topbar mein bhi foran naya naam aa jata hai
// (organizationApi auth slice ko update karta hai).
// Form alag component mein hai jo server ka naam aane par naya ban-ta hai, taake form hamesha taaza naam se shuru ho.

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { applyFormError, getErrorMessage } from '../../../api/helpers.js';
import { useGetOrganizationQuery, useUpdateOrganizationMutation } from '../../../api/organizationApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Input from '../../../components/ui/Input.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { usePermission } from '../../../hooks/usePermission.js';
import { formatDate } from '../../../lib/format.js';

const schema = z.object({ name: z.string().trim().min(1, 'Business name is required').max(120, 'Name is too long') });

function OrganizationForm({ organization, canEdit }) {
  const [updateOrganization, { isLoading }] = useUpdateOrganizationMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: organization.name } });

  const onSubmit = async (values) => {
    setFormError('');
    if (values.name.trim() === organization.name) {
      toast.info('Nothing to save');
      return;
    }
    try {
      await updateOrganization({ name: values.name.trim() }).unwrap();
      toast.success('Business name updated');
    } catch (error) {
      applyFormError(error, { fields: ['name'], setError, setFormError });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6"
    >
      {formError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </div>
      )}
      <Input label="Business name" required disabled={!canEdit} error={errors.name?.message} {...register('name')} />
      <Input
        label="Business code"
        value={organization.slug}
        disabled
        readOnly
        hint="Used internally. It never changes."
      />
      <p className="text-sm text-slate-500">Created on {formatDate(organization.createdAt)}</p>
      {canEdit ? (
        <div className="flex justify-end">
          <Button type="submit" loading={isLoading}>
            Save changes
          </Button>
        </div>
      ) : (
        <p className="text-sm text-slate-500">Only the owner can change these settings.</p>
      )}
    </form>
  );
}

export default function OrganizationSettingsPage() {
  const { can } = usePermission();
  const { data: organization, error, isLoading, refetch } = useGetOrganizationQuery();

  return (
    <>
      <PageHeader title="Organization" description="Your business details." />
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner label="Loading organization" />
        </div>
      ) : error || !organization ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load organization"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      ) : (
        <OrganizationForm key={organization.name} organization={organization} canEdit={can('organization:write')} />
      )}
    </>
  );
}
