'use client';

import { useEffect, useRef } from 'react';
import { messages } from '@/config/messages.fr.ts';

/**
 * Champ de recherche de la galerie : soumet le formulaire GET parent après
 * 300 ms de pause de frappe, pour filtrer côté serveur sans bouton explicite.
 */
export function GallerySearchInput({ defaultValue }: { defaultValue: string }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <input
      ref={inputRef}
      id="gallery-search"
      data-testid="gallery-search"
      name="q"
      type="search"
      defaultValue={defaultValue}
      placeholder={messages['gallery.search']}
      onChange={() => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          inputRef.current?.form?.requestSubmit();
        }, 300);
      }}
      className="h-11 min-w-0 flex-1 bg-transparent text-md text-ink outline-none placeholder:text-muted"
    />
  );
}
