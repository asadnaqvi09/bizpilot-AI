// Customers tab: top 20 customers. Bina customer ki sales "Walk-in customers" mein aati hain.

import { useGetReportCustomersQuery } from '../../../api/reportApi.js';
import Table from '../../../components/ui/Table.jsx';
import { formatNumber } from '../../../lib/format.js';
import { profitColumns } from './profitColumns.jsx';
import ReportState from './ReportState.jsx';

export default function CustomersTab({ range }) {
  const query = useGetReportCustomersQuery(range);
  return (
    <ReportState query={query}>
      {(data) => (
        <Table
          columns={profitColumns({ key: 'name', header: 'Customer' }, [
            { key: 'sales', header: 'Sales', align: 'right', render: (row) => formatNumber(row.sales) },
          ])}
          rows={data.rows}
          rowKey={(row) => String(row.customerId)}
          emptyTitle="No sales in this period"
        />
      )}
    </ReportState>
  );
}
