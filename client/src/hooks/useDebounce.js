// Value ko thori der (delay) tak rok kar deta hai. Search box mein har akshar par server ko request na jaye,
// is liye: user likhna band kare tab (400ms baad) hi nayi value milti hai aur query chalti hai.

import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // value dobara badli to purana timer cancel
  }, [value, delay]);

  return debounced;
}
