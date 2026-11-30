'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EditorLayoutMode } from '@/hooks/use-breakpoint.ts';

export type EditorTab =
  | 'templates'
  | 'elements'
  | 'text'
  | 'uploads'
  | 'background'
  | 'tools'
  | 'projects'
  | 'position'
  | 'edit-image'
  | null;

export type SelectionSummary = {
  type: 'none' | 'text' | 'image' | 'shape' | 'group' | 'multi';
  ids: string[];
  locked: boolean;
};

type EditorUIState = {
  mode: EditorLayoutMode;
  activeTab: EditorTab;
  panelCollapsed: boolean;
  sheet: { open: boolean; kind: string | null; snap: 'peek' | 'full' };
  selection: SelectionSummary;
  zoom: number;
  fitMode: boolean;
  pan: { x: number; y: number };
  isTransforming: boolean;
  textEditing: boolean;
  cropping: boolean;
  setMode: (mode: EditorLayoutMode) => void;
  openTab: (tab: EditorTab) => void;
  togglePanel: () => void;
  setPanelCollapsed: (collapsed: boolean) => void;
  openSheet: (kind: string, snap?: 'peek' | 'full') => void;
  closeSheet: () => void;
  setSelection: (selection: Partial<SelectionSummary>) => void;
  setZoom: (zoom: number, manual?: boolean) => void;
  setFitMode: (fitMode: boolean) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setTransforming: (value: boolean) => void;
  setTextEditing: (value: boolean) => void;
  setCropping: (value: boolean) => void;
};

export const useEditorUi = create<EditorUIState>()(
  persist(
    (set) => ({
      mode: 'desktop',
      activeTab: null,
      panelCollapsed: false,
      sheet: { open: false, kind: null, snap: 'full' },
      selection: { type: 'none', ids: [], locked: false },
      zoom: 1,
      fitMode: true,
      pan: { x: 0, y: 0 },
      isTransforming: false,
      textEditing: false,
      cropping: false,
      setMode: (mode) => set({ mode }),
      openTab: (activeTab) => set({ activeTab, panelCollapsed: false }),
      togglePanel: () => set((state) => ({ panelCollapsed: !state.panelCollapsed })),
      setPanelCollapsed: (panelCollapsed) => set({ panelCollapsed }),
      openSheet: (kind, snap = 'full') =>
        set({ sheet: { open: true, kind, snap } }),
      closeSheet: () => set({ sheet: { open: false, kind: null, snap: 'full' } }),
      setSelection: (selection) =>
        set((state) => ({ selection: { ...state.selection, ...selection } })),
      setZoom: (zoom, manual = true) =>
        set((state) => ({ zoom, fitMode: manual ? false : state.fitMode })),
      setFitMode: (fitMode) => set({ fitMode }),
      setPan: (pan) => set({ pan }),
      setTransforming: (isTransforming) => set({ isTransforming }),
      setTextEditing: (textEditing) => set({ textEditing }),
      setCropping: (cropping) => set({ cropping }),
    }),
    {
      name: 'ui.panel.collapsed',
      partialize: (state) => ({ panelCollapsed: state.panelCollapsed }),
    }
  )
);
