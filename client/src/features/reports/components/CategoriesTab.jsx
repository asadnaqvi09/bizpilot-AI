// Categories tab: category ke hisaab se revenue aur profit.

import { useGetReportCategoriesQuery } from '../../../api/reportApi.js';
import Table from '../../../components/ui/Table.jsx';
import { profitColumns } from './profitColumns.jsx';
import ReportState from './ReportState.jsx';

export default function CategoriesTab({ range }) {
  const query = useGetReportCategoriesQuery(range);
  return (
    <ReportState query={query}>
      {(data) => (
        <Table
          columns={profitColumns({ key: 'name', header: 'Category' })}
          rows={data.rows}
          rowKey={(row) => String(row.categoryId)}
          emptyTitle="No sales in this period"
        />
      )}
    </ReportState>
  );
}
