import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { TemplateCard } from '@/components/library/TemplateCard';
import { TemplateDetailActions } from '@/components/library/TemplateDetailActions';
import { message, messages } from '@/config/messages.fr.ts';
import { listContentTemplates } from '@/features/library/content-templates';
import { listTemplatePage } from '@/features/library/service';
import { loadDetailTemplate } from '@/features/library/template-detail';
import type { TemplateItem } from '@/features/library/types';
import { isSlug } from '@/features/library/validation';

type Props = { params: Promise<{ slug: string }> };

// Le proxy vérifie l'existence avant le rendu pour garantir un vrai 404.
export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();

  let template;
  try {
    template = await loadDetailTemplate(slug);
  } catch {
    return { title: messages['nav.models'] };
  }
  if (!template) notFound();

  const descriptionBase =
    template.description?.trim() ||
    `Personnalisez le modèle « ${template.title} » dans l’éditeur, ajoutez votre texte et téléchargez votre création.`;
  const description = `${descriptionBase} — ${template.title}`.slice(0, 155);
  const title = template.title.length > 60 ? `${template.title.slice(0, 57)}…` : template.title;

  return {
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      images: template.thumbnailUrl ? [template.thumbnailUrl] : [],
    },
  };
}

export default async function TemplateDetailPage({ params }: Props) {
  const { slug } = await params;
  await connection();
  if (!isSlug(slug)) notFound();

  let template;
  try {
    template = await loadDetailTemplate(slug);
  } catch {
    return (
      <main className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
        <p className="rounded-xl border border-line bg-surface p-6 text-base text-muted">
          {messages['detail.unavailable']}
        </p>
      </main>
    );
  }
  if (!template) notFound();

  const sameCategory = listContentTemplates({
    type: template.type,
    category: template.categorySlug,
    q: null,
    sort: 'recent',
  }).filter((item) => item.slug !== template.slug);
  // Compléter avec les autres modèles du même type pour toujours proposer
  // au moins six suggestions (UI_SPEC §23).
  const sameType = listContentTemplates({
    type: template.type,
    category: null,
    q: null,
    sort: 'recent',
  }).filter(
    (item) => item.slug !== template.slug && !sameCategory.some((entry) => entry.slug === item.slug),
  );
  let similar: TemplateItem[] = [...sameCategory, ...sameType].slice(0, 12);
  if (similar.length === 0) {
    try {
      const page = await listTemplatePage({
        type: template.type,
        category: template.categorySlug,
        q: null,
        sort: 'recent',
        page: 1,
        pageSize: 12,
      });
      similar = page.items.filter((item) => item.id !== template.id).slice(0, 12);
    } catch {
      similar = [];
    }
  }

  const format =
    template.width && template.height
      ? message('creationFormat.dimensions', {
          width: template.width,
          height: template.height,
        })
      : messages['detail.notProvided'];

  return (
    <main className="mx-auto max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 lg:pb-16">
      <nav data-testid="breadcrumb" aria-label="Fil d’Ariane" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/modeles" className="hover:text-primary hover:underline">
              {messages['nav.models']}
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li>
            {template.categorySlug ? (
              <Link
                href={`/modeles?category=${encodeURIComponent(template.categorySlug)}`}
                className="hover:text-primary hover:underline"
              >
                {template.categoryName ?? messages['detail.notProvided']}
              </Link>
            ) : (
              messages['detail.notProvided']
            )}
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="page">{template.title}</li>
        </ol>
      </nav>

      <h1 className="mt-6 text-3xl font-bold text-ink">{template.title}</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
        <section aria-label={message('detail.preview', { title: template.title })}>
          <div className="flex min-h-64 items-center justify-center rounded-2xl bg-gray-100 p-4 sm:p-8">
            {template.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={template.thumbnailUrl}
                alt={message('gallery.preview', { title: template.title })}
                width={template.width ?? 512}
                height={template.height ?? 512}
                className="max-h-[70dvh] w-full object-contain shadow-e3"
              />
            ) : (
              <p className="text-sm text-muted">{messages['gallery.noPreview']}</p>
            )}
          </div>

          <section className="mt-8 space-y-4 lg:hidden">
            <p className="text-base text-muted">
              {template.description ?? messages['detail.noDescription']}
            </p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted">{messages['detail.category']}</dt>
                <dd className="font-medium text-ink">
                  {template.categoryName ?? messages['detail.notProvided']}
                </dd>
              </div>
              <div>
                <dt className="text-muted">{messages['detail.format']}</dt>
                <dd className="font-medium text-ink">{format}</dd>
              </div>
              <div>
                <dt className="text-muted">{messages['detail.license']}</dt>
                <dd className="font-medium text-ink">{messages['detail.notProvided']}</dd>
              </div>
              <div>
                <dt className="text-muted">{messages['detail.author']}</dt>
                <dd className="font-medium text-ink">{messages['detail.unknownAuthor']}</dd>
              </div>
            </dl>
            <Link
              href={`/signaler?modele=${encodeURIComponent(template.slug)}`}
              className="inline-flex min-h-11 items-center text-sm text-muted hover:text-danger hover:underline"
            >
              {messages['report.link']}
            </Link>
          </section>
        </section>

        <section
          data-testid="template-info"
          className="space-y-4 lg:sticky lg:top-[calc(var(--site-header-h)+24px)] lg:self-start"
        >
          <TemplateDetailActions slug={template.slug} />

          <div className="hidden space-y-4 lg:block">
          <div className="flex flex-wrap items-center gap-2">
            {template.categorySlug ? (
              <Link
                href={`/modeles?category=${encodeURIComponent(template.categorySlug)}`}
                className="inline-flex min-h-8 items-center rounded-full bg-primary-tint px-3 text-sm font-medium text-brand-700 hover:underline"
              >
                {template.categoryName ?? messages['detail.notProvided']}
              </Link>
            ) : null}
            <span className="rounded-full border border-line px-3 py-1 text-sm text-muted">
              {template.type === 'meme'
                ? messages['gallery.type.meme']
                : messages['gallery.type.sticker']}
            </span>
          </div>

          <p className="text-md text-muted">
            {template.description ?? messages['detail.noDescription']}
          </p>

          <dl className="divide-y divide-line border-y border-line text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{messages['detail.format']}</dt>
              <dd className="text-right font-medium text-ink">{format}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{messages['detail.license']}</dt>
              <dd className="text-right font-medium text-ink">
                {messages['detail.notProvided']}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{messages['detail.author']}</dt>
              <dd className="text-right font-medium text-ink">
                {messages['detail.unknownAuthor']}
              </dd>
            </div>
          </dl>

          <Link
            href={`/signaler?modele=${encodeURIComponent(template.slug)}`}
            data-testid="template-report"
            className="inline-flex min-h-11 items-center text-sm text-muted hover:text-danger hover:underline"
          >
            {messages['report.link']}
          </Link>
          </div>
        </section>
      </div>

      {similar.length > 0 ? (
        <section
          data-testid="similar-templates"
          className="mt-12 space-y-4"
          aria-labelledby="similar-templates-title"
        >
          <h2 id="similar-templates-title" className="text-2xl font-bold text-ink">
            {messages['template.similar']}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {similar.map((item) => (
              <li key={item.id}>
                <TemplateCard template={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
