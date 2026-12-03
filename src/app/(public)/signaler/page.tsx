import { Suspense } from 'react';
import Link from 'next/link';
import { messages } from '@/config/messages.fr.ts';

export const metadata = { title: messages['report.title'] };

async function ReportNotice({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const modele = typeof params.modele === 'string' ? params.modele : null;

  return (
    <p className="text-base text-ink">
      {modele ? messages['report.notice'] : messages['report.selectCreation']}
    </p>
  );
}

export default function ReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-[720px] space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">{messages['report.title']}</h1>
      <p className="text-lg text-muted">{messages['report.subtitle']}</p>
      <div className="space-y-4 rounded-xl border border-line bg-surface p-6">
        <Suspense
          fallback={<p className="text-base text-muted">{messages['common.loading']}</p>}
        >
          <ReportNotice searchParams={searchParams} />
        </Suspense>
        <Link
          href="/explore"
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-semibold text-on-brand hover:bg-primary-hover"
        >
          {messages['report.browse']}
        </Link>
      </div>
    </main>
  );
}
