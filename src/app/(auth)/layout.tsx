import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900">{children}</div>;
}
