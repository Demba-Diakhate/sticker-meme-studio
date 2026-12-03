'use client';

import { useSyncExternalStore } from 'react';

export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type EditorLayoutMode = 'mobile' | 'tablet' | 'desktop';

export type BreakpointSnapshot = {
  width: number;
  height: number;
  breakpoint: Breakpoint;
  mode: EditorLayoutMode;
  compactLandscape: boolean;
  finePointer: boolean;
  coarsePointer: boolean;
};

/** Valeur stable côté serveur ; la valeur client est lue après hydratation. */
const SERVER_SNAPSHOT: BreakpointSnapshot = {
  width: 1440,
  height: 900,
  breakpoint: 'lg',
  mode: 'desktop',
  compactLandscape: false,
  finePointer: true,
  coarsePointer: false,
};

const COMPACT_LANDSCAPE = '(orientation: landscape) and (max-height: 500px)';
const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const COARSE_POINTER = '(pointer: coarse)';

const listeners = new Set<() => void>();
let detach: Array<() => void> = [];

function breakpointFor(width: number): Breakpoint {
  if (width < 480) return 'xs';
  if (width < 768) return 'sm';
  if (width < 1024) return 'md';
  if (width < 1280) return 'lg';
  if (width < 1600) return 'xl';
  return '2xl';
}

function modeFor(width: number): EditorLayoutMode {
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function readEnvironment(): BreakpointSnapshot {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;

  const width = window.innerWidth;
  const height = window.innerHeight;

  return {
    width,
    height,
    breakpoint: breakpointFor(width),
    mode: modeFor(width),
    compactLandscape: window.matchMedia(COMPACT_LANDSCAPE).matches,
    finePointer: window.matchMedia(FINE_POINTER).matches,
    coarsePointer: window.matchMedia(COARSE_POINTER).matches,
  };
}

let currentSnapshot: BreakpointSnapshot = readEnvironment();

function sameSnapshot(a: BreakpointSnapshot, b: BreakpointSnapshot): boolean {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.breakpoint === b.breakpoint &&
    a.mode === b.mode &&
    a.compactLandscape === b.compactLandscape &&
    a.finePointer === b.finePointer &&
    a.coarsePointer === b.coarsePointer
  );
}

function update(): void {
  const next = readEnvironment();
  if (sameSnapshot(currentSnapshot, next)) return;
  currentSnapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (listeners.size === 1 && typeof window !== 'undefined') {
    currentSnapshot = readEnvironment();
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update);

    const queries = [
      window.matchMedia(COMPACT_LANDSCAPE),
      window.matchMedia(FINE_POINTER),
      window.matchMedia(COARSE_POINTER),
    ];
    const onQueryChange = () => update();
    queries.forEach((query) => query.addEventListener('change', onQueryChange));

    detach = [
      () => window.removeEventListener('resize', update),
      () => window.removeEventListener('orientationchange', update),
      ...queries.map((query) => () => query.removeEventListener('change', onQueryChange)),
    ];
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      detach.forEach((fn) => fn());
      detach = [];
      currentSnapshot = SERVER_SNAPSHOT;
    }
  };
}

/** Mode de mise en page déterminé par la largeur, jamais par le user-agent. */
export function useBreakpoint(): BreakpointSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => currentSnapshot,
    () => SERVER_SNAPSHOT
  );
}

export function useEditorLayoutMode(): EditorLayoutMode {
  return useBreakpoint().mode;
}
