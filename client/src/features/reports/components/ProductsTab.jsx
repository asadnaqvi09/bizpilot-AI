// Products tab: top 20 products, revenue / profit / units sold ke hisaab se sort.

import { useState } from 'react';
import { useGetReportTopProductsQuery } from '../../../api/reportApi.js';
import Select from '../../../components/ui/Select.jsx';
import Table from '../../../components/ui/Table.jsx';
import { EstimateNotice, profitColumns } from './profitColumns.jsx';
import ReportState from './ReportState.jsx';

export default function ProductsTab({ range }) {
  const [sortBy, setSortBy] = useState('profit');
  const query = useGetReportTopProductsQuery({ ...range, sortBy, limit: 20 });

  return (
    <div className="space-y-4">
      <div className="w-56">
        <Select label="Rank by" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
          <option value="profit">Profit</option>
          <option value="revenue">Revenue</option>
          <option value="quantity">Units sold</option>
        </Select>
      </div>
      <ReportState query={query}>
        {(data) => {
          const revenue = data.rows.reduce((sum, row) => sum + row.revenue, 0);
          const estimated = data.rows.reduce((sum, row) => sum + (row.revenue * row.estimatedSharePercent) / 100, 0);
          return (
            <div className="space-y-3">
              <EstimateNotice percent={revenue ? Math.round((estimated / revenue) * 10) / 10 : 0} />
              <Table
                columns={profitColumns({ key: 'name', header: 'Product' })}
                rows={data.rows}
                rowKey={(row) => row.productId}
                emptyTitle="No sales in this period"
              />
            </div>
          );
        }}
      </ReportState>
    </div>
  );
}
