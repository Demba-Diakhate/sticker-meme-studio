import Link from 'next/link';
import { CreationModerationForm } from '@/components/admin/CreationModerationForm';
import { ReportDecisionForm } from '@/components/admin/ReportDecisionForm';
import type { AdminLogItem, AdminReportItem } from '@/features/moderation/types';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export function AdminDashboard({
  reports,
  logs,
}: {
  reports: AdminReportItem[];
  logs: AdminLogItem[];
}) {
  const creations = new Map(
    reports.map((report) => [
      report.creationId,
      { id: report.creationId, title: report.creationTitle, status: report.creationStatus },
    ])
  );

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Signalements</h2>
          <p className="mt-1 text-sm text-slate-400">
            Un signalement ne modifie jamais le contenu : une décision humaine est requise.
          </p>
        </div>
        {reports.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
            Aucun signalement pour le moment.
          </p>
        ) : (
          <ul className="space-y-3">
            {reports.map((report) => (
              <li key={report.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={`/share/${report.creationId}`}
                    className="font-semibold text-violet-200 hover:text-violet-100"
                  >
                    {report.creationTitle}
                  </Link>
                  <span className="text-xs text-slate-400">{formatDate(report.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  Motif : <span className="font-semibold text-white">{report.reason}</span> · Signalé
                  par {report.reporterLabel} · Statut : {report.status}
                </p>
                {report.description ? (
                  <p className="mt-2 rounded-xl bg-slate-950/60 px-3 py-2 text-sm text-slate-300">
                    {report.description}
                  </p>
                ) : null}
                <div className="mt-3">
                  <ReportDecisionForm reportId={report.id} status={report.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Modération des créations signalées</h2>
          <p className="mt-1 text-sm text-slate-400">
            Masquer rend la création invisible ; retirer la marque comme contenu interdit. Chaque
            action est journalisée.
          </p>
        </div>
        {creations.size === 0 ? (
          <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
            Aucune création signalée.
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {[...creations.values()].map((creation) => (
              <li key={creation.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="font-semibold text-white">{creation.title}</p>
                <p className="break-all text-xs text-slate-500">{creation.id}</p>
                <div className="mt-3">
                  <CreationModerationForm creationId={creation.id} status={creation.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Journal de modération</h2>
        {logs.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
            Aucune action administrative enregistrée.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Administrateur</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Création</th>
                  <th className="px-4 py-3">Raison</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {logs.map((log) => (
                  <tr key={log.id} className="text-slate-300">
                    <td className="px-4 py-3 text-xs">{formatDate(log.createdAt)}</td>
                    <td className="px-4 py-3 text-xs">{log.adminLabel}</td>
                    <td className="px-4 py-3 font-semibold text-white">{log.action}</td>
                    <td className="px-4 py-3 text-xs">
                      <Link href={`/share/${log.creationId}`} className="text-violet-200 hover:text-violet-100">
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
