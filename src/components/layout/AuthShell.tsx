import { SITE_NAME } from '@/config/site.ts';
import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/40 sm:p-8">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-violet-600">
            <Sparkles aria-hidden className="size-6 text-white" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-widest text-violet-300">
              {SITE_NAME}
            </p>
            <h1 className="text-xl font-bold text-white">{title}</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-relaxed text-slate-300">{description}</p>
        {children}
        {footer ? <div className="mt-6 text-sm text-slate-400">{footer}</div> : null}
      </div>
    </main>
  );
}
