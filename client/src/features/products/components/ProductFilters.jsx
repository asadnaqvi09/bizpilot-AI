// Products list ke upar ke filters: search, category, status (Active/Inactive) aur "Low stock only".
// Yeh sirf dikhata hai; value parent (ProductsPage) ke paas rehti hai. onChange({ key: value }) se parent ko batata hai.
// Khali string '' ka matlab "koi filter nahi" (cleanParams usay request se hata deta hai).

import SearchInput from '../../../components/common/SearchInput.jsx';
import Select from '../../../components/ui/Select.jsx';

export default function ProductFilters({ search, onSearchChange, filters, onFilterChange, categories = [] }) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="sm:w-72">
        <SearchInput value={search} onChange={onSearchChange} placeholder="Search by name or SKU" />
      </div>
      <div className="sm:w-48">
        <Select
          aria-label="Filter by category"
          value={filters.categoryId ?? ''}
          onChange={(event) => onFilterChange({ categoryId: event.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="sm:w-40">
        <Select
          aria-label="Filter by status"
          value={filters.isActive ?? ''}
          onChange={(event) => onFilterChange({ isActive: event.target.value })}
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>
      </div>
      <label className="flex h-10 items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={filters.lowStock === 'true'}
          onChange={(event) => onFilterChange({ lowStock: event.target.checked ? 'true' : '' })}
          className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        Low stock only
      </label>
    </div>
  );
}
