// Organization (business) ki settings: naam, timezone, currency, locale. Sirf owner (organization:write) badal sakta hai;
// baqi roles sirf dekh sakte hain. Slug (business ka stable code) kabhi nahi badalta.
//   timezone : AI ka "aaj", dashboard ka mahina aur reports isi se chalte hain
//   currency : sirf 2-decimal currencies. DHYAN: badalne se purane amounts convert NAHI hote, sirf unka naam badalta hai.
//   locale   : numbers aur amounts ki shakal (1,250.50 ya 1.250,50)
// Naye settings save hote hi poori app mein lag jati hain (AppLayout pages naye sire banata hai).
// Form alag component mein hai jo server ki values aane par naya ban-ta hai, taake form hamesha taaza values se shuru ho.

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
import Select from '../../../components/ui/Select.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { usePermission } from '../../../hooks/usePermission.js';
import { formatDate } from '../../../lib/format.js';

const schema = z.object({
  name: z.string().trim().min(1, 'Business name is required').max(120, 'Name is too long'),
  timezone: z.string().min(1, 'Choose a time zone'),
  currency: z.string().min(1, 'Choose a currency'),
  locale: z.string().min(1, 'Choose a number format'),
});

// Aam currencies (sab 2-decimal). Server in ke ilawa bhi koi bhi 2-decimal currency maanta hai; yahan sirf chunne ki suhulat hai.
const CURRENCIES = [
  ['PKR', 'Pakistani Rupee'],
  ['USD', 'US Dollar'],
  ['EUR', 'Euro'],
  ['GBP', 'British Pound'],
  ['AED', 'UAE Dirham'],
  ['SAR', 'Saudi Riyal'],
  ['INR', 'Indian Rupee'],
  ['BDT', 'Bangladeshi Taka'],
  ['CAD', 'Canadian Dollar'],
  ['AUD', 'Australian Dollar'],
  ['NZD', 'New Zealand Dollar'],
  ['SGD', 'Singapore Dollar'],
  ['MYR', 'Malaysian Ringgit'],
  ['TRY', 'Turkish Lira'],
  ['EGP', 'Egyptian Pound'],
  ['ZAR', 'South African Rand'],
  ['NGN', 'Nigerian Naira'],
  ['KES', 'Kenyan Shilling'],
  ['CNY', 'Chinese Yuan'],
];

const LOCALES = [
  ['en-PK', 'English (Pakistan)'],
  ['ur-PK', 'Urdu (Pakistan)'],
  ['en-US', 'English (United States)'],
  ['en-GB', 'English (United Kingdom)'],
  ['en-IN', 'English (India)'],
  ['en-AE', 'English (UAE)'],
  ['ar-AE', 'Arabic (UAE)'],
  ['ar-SA', 'Arabic (Saudi Arabia)'],
  ['en-AU', 'English (Australia)'],
  ['en-CA', 'English (Canada)'],
  ['de-DE', 'German (Germany)'],
  ['fr-FR', 'French (France)'],
  ['es-ES', 'Spanish (Spain)'],
  ['tr-TR', 'Turkish (Turkey)'],
  ['bn-BD', 'Bangla (Bangladesh)'],
];

// Business ki maujooda value list mein na ho (jaise koi purani/alag value) to bhi dropdown mein nazar aaye
function withCurrent(options, value) {
  return options.some(([code]) => code === value) ? options : [[value, value], ...options];
}

function OrganizationForm({ organization, canEdit }) {
  const [updateOrganization, { isLoading }] = useUpdateOrganizationMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization.name,
      timezone: organization.timezone,
      currency: organization.currency,
      locale: organization.locale,
    },
  });

  const timeZones = withCurrent(
    Intl.supportedValuesOf('timeZone').map((zone) => [zone, zone.replaceAll('_', ' ')]),
    organization.timezone,
  );

  const onSubmit = async (values) => {
    setFormError('');
    // Sirf badli hui fields bhejte hain
    const changes = {};
    for (const field of ['name', 'timezone', 'currency', 'locale']) {
      const value = values[field].trim();
      if (value !== organization[field]) changes[field] = value;
    }
    if (Object.keys(changes).length === 0) {
      toast.info('Nothing to save');
      return;
    }
    try {
      await updateOrganization(changes).unwrap();
      toast.success('Settings updated');
    } catch (error) {
      applyFormError(error, { fields: ['name', 'timezone', 'currency', 'locale'], setError, setFormError });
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

      <div className="space-y-1">
        <Select label="Time zone" disabled={!canEdit} error={errors.timezone?.message} {...register('timezone')}>
          {timeZones.map(([zone, label]) => (
            <option key={zone} value={zone}>
              {label}
            </option>
          ))}
        </Select>
        {canEdit && (
          <button
            type="button"
            className="text-sm text-brand-600 hover:underline"
            onClick={() =>
              setValue('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone, { shouldDirty: true })
            }
          >
            Use this device&apos;s time zone
          </button>
        )}
        <p className="text-sm text-slate-500">
          Decides what &quot;today&quot; and &quot;this month&quot; mean in reports and the AI assistant.
        </p>
      </div>

      <Select label="Currency" disabled={!canEdit} error={errors.currency?.message} {...register('currency')}>
        {withCurrent(CURRENCIES, organization.currency).map(([code, name]) => (
          <option key={code} value={code}>
            {code} · {name === code ? code : name}
          </option>
        ))}
      </Select>
      <p className="-mt-2 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
        Changing the currency only changes how amounts are labelled. Existing prices and totals are not converted.
      </p>

      <Select label="Number format" disabled={!canEdit} error={errors.locale?.message} {...register('locale')}>
        {withCurrent(LOCALES, organization.locale).map(([code, name]) => (
          <option key={code} value={code}>
            {name} · {code}
          </option>
        ))}
      </Select>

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
      <PageHeader title="Organization" description="Your business details and regional settings." />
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
        <OrganizationForm
          key={`${organization.name}-${organization.timezone}-${organization.currency}-${organization.locale}`}
          organization={organization}
          canEdit={can('organization:write')}
        />
      )}
    </>
  );
}
