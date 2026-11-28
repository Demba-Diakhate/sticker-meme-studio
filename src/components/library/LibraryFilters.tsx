import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import type { CategoryItem } from '@/features/library/types';
import { buildLibraryQuery, type CreationQuery } from '@/features/library/validation';

const INPUT_CLASS =
  'w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30';

export function LibraryFilters({
  basePath,
  query,
  categories,
  fixedType,
}: {
  basePath: string;
  query: CreationQuery;
  categories: CategoryItem[];
  fixedType: 'meme' | 'sticker' | null;
}) {
  const resetHref = `${basePath}${buildLibraryQuery({ type: fixedType ?? 'all' })}`;

  return (
    <form
      method="get"
      action={basePath}
      className="grid gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {fixedType ? <input type="hidden" name="type" value={fixedType} /> : null}

      <label className="space-y-2 text-xs text-slate-300">
        Recherche
        <input
          type="search"
          name="q"
          defaultValue={query.q ?? ''}
          maxLength={80}
          placeholder="Titre ou description"
          className={INPUT_CLASS}
        />
      </label>

      <label className="space-y-2 text-xs text-slate-300">
        Catégorie
        <select name="category" defaultValue={query.category ?? 'all'} className={INPUT_CLASS}>
          <option value="all">Toutes les catégories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      {fixedType ? null : (
        <label className="space-y-2 text-xs text-slate-300">
          Type
          <select name="type" defaultValue={query.type} className={INPUT_CLASS}>
            <option value="all">Memes et stickers</option>
            <option value="meme">Memes</option>
            <option value="sticker">Stickers</option>
          </select>
        </label>
      )}

      <label className="space-y-2 text-xs text-slate-300">
        Tri
        <select name="sort" defaultValue={query.sort} className={INPUT_CLASS}>
          <option value="recent">Plus récents</option>
          <option value="popular">Plus populaires</option>
        </select>
      </label>

      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit">Filtrer</Button>
        <Link
          href={resetHref}
          className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-slate-300 hover:text-white"
        >
          Réinitialiser
        </Link>
      </div>
    </form>
  );
}
