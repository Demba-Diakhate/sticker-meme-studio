import Link from 'next/link';
import { buildLibraryQuery, type CreationQuery } from '@/features/library/validation';

const LINK_CLASS =
  'inline-flex min-h-10 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-slate-200 hover:border-violet-500/50 hover:text-white';

export function Pagination({
  basePath,
  query,
  totalPages,
}: {
  basePath: string;
  query: CreationQuery;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (page: number) =>
    `${basePath}${buildLibraryQuery({ ...query, page })}`;

  return (
    <nav aria-label="Pagination de la bibliothèque" className="flex flex-wrap items-center justify-center gap-3">
      {query.page > 1 ? (
        <Link href={hrefFor(query.page - 1)} className={LINK_CLASS}>
          Précédent
        </Link>
      ) : (
        <span aria-disabled className={`${LINK_CLASS} opacity-40`}>
          Précédent
        </span>
      )}

      <span className="text-sm text-slate-300">
        Page {query.page} sur {totalPages}
      </span>

      {query.page < totalPages ? (
        <Link href={hrefFor(query.page + 1)} className={LINK_CLASS}>
          Suivant
        </Link>
      ) : (
        <span aria-disabled className={`${LINK_CLASS} opacity-40`}>
          Suivant
        </span>
      )}
    </nav>
  );
}
