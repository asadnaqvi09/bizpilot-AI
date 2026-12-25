// Jo page abhi nahi bana uski jagah ye dikhta hai (router mein). Page ban jaye to router mein ye hat jata hai.

import { Construction } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import PageHeader from './PageHeader.jsx';

export default function ComingSoon({ title }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          icon={Construction}
          title="Coming soon"
          description="This page will be built in an upcoming phase."
        />
      </div>
    </>
  );
}
