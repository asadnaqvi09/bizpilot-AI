// Reports page (permission 'report:read'): Overview, Products, Categories, Customers, Stock.
// Upar tareekh ki range (business ke timezone ke din), dayen taraf "Export CSV" (jo tab khula hai uski CSV).
// Har tab apna data khud mangta hai (RTK Query), range galat ho to koi request nahi jati.

import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useExportReportMutation } from '../../../api/reportApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import { useAppSelector } from '../../../app/hooks.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import Button from '../../../components/ui/Button.jsx';
import { cn } from '../../../lib/cn.js';
import { downloadText } from '../../../lib/download.js';
import { DEFAULT_PRESET, presetRange, rangeProblem, todayIn } from '../../../lib/reportRange.js';
import { selectOrganization } from '../../auth/authSlice.js';
import CategoriesTab from '../components/CategoriesTab.jsx';
import CustomersTab from '../components/CustomersTab.jsx';
import DateRangeBar from '../components/DateRangeBar.jsx';
import OverviewTab from '../components/OverviewTab.jsx';
import ProductsTab from '../components/ProductsTab.jsx';
import StockTab from '../components/StockTab.jsx';

// tab -> (naam, server ka export report)
const TABS = [
  { id: 'overview', label: 'Overview', report: 'sales-trend' },
  { id: 'products', label: 'Products', report: 'top-products' },
  { id: 'categories', label: 'Categories', report: 'categories' },
  { id: 'customers', label: 'Customers', report: 'customers' },
  { id: 'stock', label: 'Stock', report: 'stock' },
];

export default function ReportsPage() {
  const organization = useAppSelector(selectOrganization);
  const timeZone = organization?.timezone ?? 'UTC';
  const [tab, setTab] = useState('overview');
  const [preset, setPreset] = useState(DEFAULT_PRESET);
  const [custom, setCustom] = useState({ fromDate: '', toDate: '' });
  const [exportReport, { isLoading: exporting }] = useExportReportMutation();

  const range = preset === 'custom' ? custom : presetRange(preset, timeZone);
  const problem = preset === 'custom' ? rangeProblem(custom) : '';
  const active = TABS.find((item) => item.id === tab);
  const needsRange = tab !== 'stock';

  const handleExport = async () => {
    try {
      const text = await exportReport({ report: active.report, ...(needsRange ? range : {}) }).unwrap();
      const filename = needsRange
        ? `${active.report}-${range.fromDate}-to-${range.toDate}.csv`
        : `stock-${todayIn(timeZone)}.csv`;
      downloadText(filename, text);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <PageHeader
        title="Reports"
        description="Sales, profit and stock, using your business time zone and currency."
        actions={
          <Button
            variant="secondary"
            icon={Download}
            loading={exporting}
            disabled={needsRange && Boolean(problem)}
            onClick={handleExport}
          >
            Export CSV
          </Button>
        }
      />

      {needsRange && (
        <DateRangeBar
          preset={preset}
          onPresetChange={setPreset}
          custom={custom}
          onCustomChange={setCustom}
          problem={problem}
        />
      )}

      <div role="tablist" aria-label="Reports" className="mb-6 flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
              tab === item.id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-600 hover:text-slate-900',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {needsRange && problem ? null : (
        <div role="tabpanel">
          {tab === 'overview' && <OverviewTab range={range} />}
          {tab === 'products' && <ProductsTab range={range} />}
          {tab === 'categories' && <CategoriesTab range={range} />}
          {tab === 'customers' && <CustomersTab range={range} />}
          {tab === 'stock' && <StockTab />}
        </div>
      )}
    </>
  );
}
