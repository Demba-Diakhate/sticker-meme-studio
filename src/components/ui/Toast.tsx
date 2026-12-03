'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { messages } from '@/config/messages.fr.ts';
import { cn } from '@/lib/utils/cn';

type ToastRequest = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

type ToastItem = ToastRequest & { id: string };

type ToastApi = {
  show: (toast: ToastRequest) => void;
  dismiss: (id: string) => void;
  announce: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (toast: ToastRequest) => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { ...toast, id }]);
      const duration = toast.actionLabel ? 6000 : 4000;
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  const announce = useCallback((next: string) => {
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(next));
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const api = useMemo(() => ({ show, dismiss, announce }), [show, dismiss, announce]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[var(--z-toast)] flex flex-col items-center gap-2 px-4 sm:bottom-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex min-h-12 w-full max-w-[var(--toast-width)] items-center gap-3 rounded-md bg-gray-900 px-4 py-3 text-base text-gray-0 shadow-e3'
            )}
          >
            <span className="flex-1">{toast.message}</span>
            {toast.actionLabel ? (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismiss(toast.id);
                }}
                className="shrink-0 text-sm font-semibold text-brand-300 hover:text-brand-200"
              >
                {toast.actionLabel}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast doit être utilisé dans ToastProvider');
  return context;
}

/** Raccourci pour le toast standard « Élément supprimé. Annuler disponible ». */
export function useDeleteToast() {
  const { show } = useToast();
  return useCallback(
    (onUndo: () => void) =>
      show({
        message: messages['toast.elementDeleted'],
        actionLabel: messages['common.undo'],
        onAction: onUndo,
      }),
    [show]
  );
}
