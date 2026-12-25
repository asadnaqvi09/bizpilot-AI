// List page ki state ek jagah: konsa page, search ka text, aur server ko bhejne wale params.
// Search debounce hota hai (400ms): user likhna band kare tab hi nayi query chalti hai.
// Search badle to page wapas 1 par aa jata hai (warna 5ve page par khali list dikhti).
//
// Istemal:
//   const { page, setPage, search, setSearch, params } = useListParams();
//   const { data } = useGetCategoriesQuery(params);   // params = { page, limit, search }

import { useMemo, useState } from 'react';
import { useDebounce } from './useDebounce.js';

export function useListParams({ limit = 20, initialFilters = {} } = {}) {
  const [page, setPage] = useState(1);
  const [search, setSearchText] = useState('');
  const [filters, setFiltersState] = useState(initialFilters);
  const debouncedSearch = useDebounce(search);

  const setSearch = (value) => {
    setSearchText(value);
    setPage(1);
  };

  // Extra filters (jaise products ka category) badlen to bhi page 1 par
  const setFilters = (next) => {
    setFiltersState((current) => ({ ...current, ...next }));
    setPage(1);
  };

  const params = useMemo(
    () => ({ page, limit, search: debouncedSearch.trim(), ...filters }),
    [page, limit, debouncedSearch, filters],
  );

  return { page, setPage, search, setSearch, filters, setFilters, params };
}
