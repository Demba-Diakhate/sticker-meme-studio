'use client';

import { useEffect, useState } from 'react';

/** Valeur stabilisée après 200 ms sans frappe (UI_SPEC.md §8.0). */
export function useDebouncedValue<T>(value: T, delay = 200): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
