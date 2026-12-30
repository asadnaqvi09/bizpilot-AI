// Ek alert ka card: severity, kya hua, kis din, aur (anomaly:write walay ko) Acknowledge / Dismiss / Reopen buttons.

import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useUpdateAnomalyMutation } from '../../../api/anomalyApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import { alertLink, describeAlert, formatDay } from '../describe.js';

const SEVERITY = {
  critical: { tone: 'red', label: 'Critical' },
  warning: { tone: 'yellow', label: 'Warning' },
};
const STATUS_LABEL = { acknowledged: 'Acknowledged', dismissed: 'Dismissed' };

export default function AlertCard({ alert }) {
  const [update, { isLoading }] = useUpdateAnomalyMutation();
  const severity = SEVERITY[alert.severity] ?? SEVERITY.warning;
  const link = alertLink(alert);

  async function setStatus(status) {
    try {
      await update({ id: alert._id, status }).unwrap();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={severity.tone}>{severity.label}</Badge>
        {alert.status !== 'open' && <Badge>{STATUS_LABEL[alert.status]}</Badge>}
        <span className="text-xs text-slate-500">{formatDay(alert.day)}</span>
      </div>
      <h2 className="mt-2 text-base font-semibold text-slate-900">{alert.title}</h2>
      <p className="mt-1 text-sm text-slate-600">{describeAlert(alert)}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {link && (
          <Link to={link} className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Review
          </Link>
        )}
        <PermissionGate permission="anomaly:write">
          <div className="ml-auto flex flex-wrap gap-2">
            {alert.status === 'open' ? (
              <>
                <Button size="sm" variant="secondary" loading={isLoading} onClick={() => setStatus('acknowledged')}>
                  Acknowledge
                </Button>
                <Button size="sm" variant="ghost" disabled={isLoading} onClick={() => setStatus('dismissed')}>
                  Dismiss
                </Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" loading={isLoading} onClick={() => setStatus('open')}>
                Reopen
              </Button>
            )}
          </div>
        </PermissionGate>
      </div>
    </article>
  );
}
