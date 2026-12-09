import Link from 'next/link';
import { CreationModerationForm } from '@/components/admin/CreationModerationForm';
import { ReportDecisionForm } from '@/components/admin/ReportDecisionForm';
import { messages, type MessageKey } from '@/config/messages.fr.ts';
import type { AdminLogItem, AdminReportItem } from '@/features/moderation/types';
import type { ModerationStatus, ReportReason, ReportStatus } from '@/types/database';
import { cn } from '@/lib/utils/cn';

export type AdminReportFilter = ReportStatus | 'all';

const REASON_LABEL_KEYS: Record<ReportReason, MessageKey> = {
  copyright: 'admin.reason.copyright',
  inappropriate: 'admin.reason.inappropriate',
  harassment: 'admin.reason.harassment',
  spam: 'admin.reason.spam',
  other: 'admin.reason.other',
};

const REPORT_STATUS_LABEL_KEYS: Record<ReportStatus, MessageKey> = {
  pending: 'admin.status.pending',
  resolved: 'admin.status.resolved',
  dismissed: 'admin.status.dismissed',
};

const CREATION_STATUS_LABEL_KEYS: Record<ModerationStatus, MessageKey> = {
  published: 'admin.creationStatus.published',
  hidden: 'admin.creationStatus.hidden',
  removed: 'admin.creationStatus.removed',
};

const ACTION_LABEL_KEYS: Record<string, MessageKey> = {
  hide: 'admin.action.hide',
  remove: 'admin.action.remove',
  restore: 'admin.action.restore',
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold',
        status === 'pending' && 'border-warning/40 bg-warning/10 text-warning',
        status === 'resolved' && 'border-success/40 bg-success/10 text-success',
        status === 'dismissed' && 'border-line bg-surface-hover text-muted',
      )}
    >
      {messages[REPORT_STATUS_LABEL_KEYS[status]]}
    </span>
  );
}

function CreationStatusBadge({ status }: { status: ModerationStatus }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold',
        status === 'published' && 'border-success/40 bg-success/10 text-success',
        status === 'hidden' && 'border-warning/40 bg-warning/10 text-warning',
        status === 'removed' && 'border-danger/40 bg-danger/10 text-danger',
      )}
    >
      {messages[CREATION_STATUS_LABEL_KEYS[status]]}
    </span>
  );
}

export function AdminDashboard({
  reports,
  logs,
  filter,
}: {
  reports: AdminReportItem[];
  logs: AdminLogItem[];
  filter: AdminReportFilter;
}) {
  const creations = new Map(
    reports.map((report) => [
      report.creationId,
      { id: report.creationId, title: report.creationTitle, status: report.creationStatus },
    ]),
  );

  return (
    <div className="space-y-8">
      <section className="space-y-4" aria-labelledby="admin-reports-title">
        <div>
          <h2 id="admin-reports-title" className="text-xl font-semibold text-ink">
            {messages['admin.reports.title']}
          </h2>
          <p className="mt-1 text-sm text-muted">{messages['admin.reports.intro']}</p>
        </div>
        {reports.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-sm text-muted">
            {filter === 'all'
              ? messages['admin.reports.empty']
              : messages['admin.reports.emptyFiltered']}
          </p>
        ) : (
          <ul className="space-y-3">
            {reports.map((report) => (
              <li
                key={report.id}
                className="rounded-xl border border-line bg-surface p-4 shadow-e1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/share/${report.creationId}`}
                    className="inline-flex min-h-11 min-w-0 items-center font-semibold text-ink hover:text-primary hover:underline"
                  >
                    <span className="truncate">{report.creationTitle}</span>
                  </Link>
                  <span className="flex shrink-0 items-center gap-2">
                    <ReportStatusBadge status={report.status} />
                    <span className="text-xs whitespace-nowrap text-muted">
                      {formatDate(report.createdAt)}
                    </span>
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {messages['admin.reports.reason']} :{' '}
                  <span className="font-semibold text-ink">
                    {messages[REASON_LABEL_KEYS[report.reason]]}
                  </span>{' '}
                  · {messages['admin.reports.reportedBy']} {report.reporterLabel}
                </p>
                {report.description ? (
                  <p className="mt-3 rounded-md bg-surface-hover px-3 py-2 text-sm text-ink">
                    {report.description}
                  </p>
                ) : null}
                <div className="mt-4">
                  <ReportDecisionForm reportId={report.id} status={report.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4" aria-labelledby="admin-moderation-title">
        <div>
          <h2 id="admin-moderation-title" className="text-xl font-semibold text-ink">
            {messages['admin.moderation.title']}
          </h2>
          <p className="mt-1 text-sm text-muted">{messages['admin.moderation.intro']}</p>
        </div>
        {creations.size === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-sm text-muted">
            {messages['admin.moderation.empty']}
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {[...creations.values()].map((creation) => (
              <li
                key={creation.id}
                className="rounded-xl border border-line bg-surface p-4 shadow-e1"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold text-ink">{creation.title}</p>
                  <CreationStatusBadge status={creation.status} />
                </div>
                <p className="mt-1 break-all text-xs text-muted">{creation.id}</p>
                <div className="mt-4">
                  <CreationModerationForm creationId={creation.id} status={creation.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4" aria-labelledby="admin-logs-title">
        <h2 id="admin-logs-title" className="text-xl font-semibold text-ink">
          {messages['admin.logs.title']}
        </h2>
        {logs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-sm text-muted">
            {messages['admin.logs.empty']}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-e1">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <caption className="px-4 pb-2 pt-4 text-left text-base font-semibold text-ink">
                {messages['admin.logs.caption']}
              </caption>
              <thead className="border-y border-line bg-surface-hover text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">{messages['admin.logs.date']}</th>
                  <th scope="col" className="px-4 py-3">{messages['admin.logs.admin']}</th>
                  <th scope="col" className="px-4 py-3">{messages['admin.logs.action']}</th>
                  <th scope="col" className="px-4 py-3">{messages['admin.logs.creation']}</th>
                  <th scope="col" className="px-4 py-3">{messages['admin.logs.reason']}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id} className="text-muted">
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink">{log.adminLabel}</td>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {ACTION_LABEL_KEYS[log.action]
                        ? messages[ACTION_LABEL_KEYS[log.action]]
                        : log.action}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <Link
                        href={`/share/${log.creationId}`}
                        title={log.creationId}
                        className="inline-flex min-h-11 items-center font-medium text-primary hover:text-primary-hover hover:underline"
                      >
                        {log.creationId.slice(0, 8)}…
                      </Link>
                    </td>
                    <td className="px-4 py-3">{log.reason ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
