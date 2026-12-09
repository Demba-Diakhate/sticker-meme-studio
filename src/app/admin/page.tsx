import { Suspense } from 'react';
import { io } from 'next/cache';
import { AdminDashboard, type AdminReportFilter } from '@/components/admin/AdminDashboard';
import { AdminShell } from '@/components/layout/AdminShell';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { message, messages } from '@/config/messages.fr.ts';
import { getAdminContext } from '@/features/auth/admin';
import { requireAdmin } from '@/features/auth/session';
import { CreationError } from '@/features/creations/service';
import { listAdminReports, listModerationLogs } from '@/features/moderation/service';
import type { ReportStatus } from '@/types/database';

export const metadata = { title: messages['admin.title'] };

type AdminPageProps = {
  searchParams: Promise<{ status?: string | string[] }>;
};

const REPORT_FILTERS: readonly AdminReportFilter[] = ['all', 'pending', 'resolved', 'dismissed'];

function parseReportFilter(raw: string | undefined): AdminReportFilter {
  return REPORT_FILTERS.includes(raw as AdminReportFilter)
    ? (raw as AdminReportFilter)
    : 'all';
}

const FILTER_LABEL_KEYS: Record<AdminReportFilter, string> = {
  all: messages['admin.filter.all'],
  pending: messages['admin.filter.pending'],
  resolved: messages['admin.filter.resolved'],
  dismissed: messages['admin.filter.dismissed'],
};

async function AdminContent({ searchParams }: AdminPageProps) {
  // La validation du JWT par le SDK Supabase lit l'heure courante : io() exclut
  // ce bloc du prerender quand Cache Components est activé.
  await io();
  const admin = await requireAdmin();
  const ctx = await getAdminContext();
  const query = await searchParams;
  const filter = parseReportFilter(
    Array.isArray(query.status) ? query.status[0] : query.status,
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
          {messages['admin.eyebrow']}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-ink">{messages['admin.title']}</h1>
        <p className="mt-2 text-sm text-muted">
          {message('admin.connectedAs', { email: admin.email ?? admin.id })}
        </p>
      </div>

      {!ctx ? (
        <Alert variant="danger">{messages['admin.rightsUnverifiable']}</Alert>
      ) : (
        <AdminData ctx={ctx} filter={filter} />
      )}
    </div>
  );
}

type AdminContext = NonNullable<Awaited<ReturnType<typeof getAdminContext>>>;

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-e1">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-bold text-ink">{value}</dd>
    </div>
  );
}

async function AdminData({ ctx, filter }: { ctx: AdminContext; filter: AdminReportFilter }) {
  let reports: Awaited<ReturnType<typeof listAdminReports>> = [];
  let logs: Awaited<ReturnType<typeof listModerationLogs>> = [];
  let errorMessage: string | null = null;
  try {
    [reports, logs] = await Promise.all([listAdminReports(ctx), listModerationLogs(ctx)]);
  } catch (error) {
    if (!(error instanceof CreationError)) throw error;
    errorMessage = error.message;
  }

  if (errorMessage) {
    return <Alert variant="danger">{errorMessage}</Alert>;
  }

  const pendingCount = reports.filter((report) => report.status === 'pending').length;
  const visibleReports =
    filter === 'all'
      ? reports
      : reports.filter((report) => report.status === (filter as ReportStatus));

  return (
    <div className="space-y-6">
      <section aria-label={messages['admin.summary.label']}>
        <dl className="grid gap-3 sm:grid-cols-3">
          <StatCard label={messages['admin.summary.pending']} value={pendingCount} />
          <StatCard label={messages['admin.summary.total']} value={reports.length} />
          <StatCard label={messages['admin.summary.logs']} value={logs.length} />
        </dl>
      </section>

      <form
        method="get"
        action="/admin"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4 shadow-e1"
      >
        <div className="min-w-52 flex-1 sm:flex-none">
          <label htmlFor="admin-status-filter" className="block text-sm font-medium text-ink">
            {messages['admin.filter.label']}
          </label>
          <select
            id="admin-status-filter"
            name="status"
            defaultValue={filter}
            className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30 sm:w-56"
          >
            {REPORT_FILTERS.map((value) => (
              <option key={value} value={value}>
                {FILTER_LABEL_KEYS[value]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">{messages['admin.filter.submit']}</Button>
      </form>

      <AdminDashboard reports={visibleReports} logs={logs} filter={filter} />
    </div>
  );
}

export default function AdminPage({ searchParams }: AdminPageProps) {
  return (
    <AdminShell>
      <Suspense
        fallback={
          <p role="status" className="text-sm text-muted">
            {messages['common.loading']}
          </p>
        }
      >
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </AdminShell>
  );
}
