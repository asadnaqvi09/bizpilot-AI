// Ek report ke teen haal: loading (spinner), error (message + dobara koshish), ya data (children(data) chalta hai).
// query = RTK Query ka hook ka nateeja, jaise <ReportState query={trend}>{(data) => ...}</ReportState>

import { TriangleAlert } from 'lucide-react';
import { getErrorMessage } from '../../../api/helpers.js';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';

export default function ReportState({ query, children }) {
  const { data, error, isLoading, refetch } = query;

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size={28} />
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          icon={TriangleAlert}
          title="Could not load this report"
          description={getErrorMessage(error)}
          action={<Button onClick={refetch}>Try again</Button>}
        />
      </div>
    );
  }
  return data ? children(data) : null;
}
