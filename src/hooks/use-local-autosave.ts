'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

/** Clé unique du brouillon local : une seule œuvre « en cours » par navigateur. */
export const DRAFT_KEY = 'meme-studio:draft.v1';

/** Identifiant d'URL du brouillon local, pour restaurer après rechargement. */
export const LOCAL_DRAFT_PROJECT_ID = 'draft-local';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

export type LocalDraft = {
  mode: EditorMode;
  title: string;
  document: unknown;
  savedAt: number;
};

/** Lecture défensive : un stockage indisponible ou corrompu ne bloque jamais l'éditeur. */
export function readDraft(): LocalDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalDraft> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.mode !== 'meme' && parsed.mode !== 'sticker') return null;
    if (!parsed.document || typeof parsed.document !== 'object') return null;
    return {
      mode: parsed.mode,
      title: typeof parsed.title === 'string' ? parsed.title : '',
      document: parsed.document,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Stockage indisponible : rien à nettoyer.
  }
}

type Autosave = {
  saveState: SaveState;
  retry: () => void;
};

/**
 * Sauvegarde automatique locale (UI_SPEC.md §19.5 et §28.2) : au plus une
 * écriture par seconde, déclenchée par la fin d'une action (révision du canvas).
 */
export function useLocalAutosave(editor: EditorApi, title: string): Autosave {
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const timerRef = useRef<number | null>(null);
  const lastWriteRef = useRef(0);
  const editorRef = useRef(editor);
  const titleRef = useRef(title);
  const revision = editor.snapshot.revision;
  const ready = editor.snapshot.ready;

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const write = useCallback(() => {
    try {
      const document = editorRef.current.exportDocument();
      if (!document) {
        setSaveState('failed');
        return;
      }
      const draft: LocalDraft = {
        mode: document.mode,
        title: titleRef.current,
        document,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      lastWriteRef.current = Date.now();
      setSaveState('saved');
      // Sur l'éditeur public, l'URL porte l'identifiant du brouillon local
      // (`?p=draft-local`) pour que le rechargement le restaure directement.
      try {
        if (window.location.pathname === '/editeur') {
          const url = new URL(window.location.href);
          if (!url.searchParams.has('p') && !url.searchParams.has('project')) {
            url.searchParams.set('p', LOCAL_DRAFT_PROJECT_ID);
            window.history.replaceState(null, '', url.toString());
          }
        }
      } catch {
        // L'historique reste optionnel : le brouillon local est déjà écrit.
      }
    } catch {
      // Quota dépassé ou stockage bloqué (navigation privée).
      setSaveState('failed');
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    const savingTimer = window.setTimeout(() => setSaveState('saving'), 0);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const sinceLast = Date.now() - lastWriteRef.current;
    const delay = Math.max(250, 1000 - sinceLast);
    timerRef.current = window.setTimeout(write, delay);
    return () => {
      window.clearTimeout(savingTimer);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [revision, ready, write]);

  const retry = useCallback(() => {
    setSaveState('saving');
    write();
  }, [write]);

  return { saveState, retry };
}
