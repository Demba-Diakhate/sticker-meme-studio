import Link from 'next/link';
import { messages } from '@/config/messages.fr.ts';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-50 to-app px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-e2">
        <p className="text-sm font-bold uppercase tracking-widest text-brand-700">404</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">{messages['notFound.title']}</h1>
        <p className="mt-3 text-md leading-relaxed text-muted">
          {messages['notFound.description']}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-5 text-base font-semibold text-on-brand shadow-e1 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-focus"
        >
          {messages['notFound.home']}
        </Link>
      </div>
    </main>
  );
}
