import { Suspense } from 'react';
import Link from 'next/link';
import { io } from 'next/cache';
import { ArrowRight, Image as ImageIcon, Search } from 'lucide-react';
import { TemplateCard } from '@/components/library/TemplateCard';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { FormatShortcuts } from '@/components/public/FormatShortcuts';
import { messages, type MessageKey } from '@/config/messages.fr.ts';
import { listTemplatePage } from '@/features/library/service';
import type { TemplateItem } from '@/features/library/types';
import { getServerAuth } from '@/features/projects/server-auth';
import { listProjects } from '@/features/projects/service';
import { buildThumbnailPath } from '@/features/projects/validation';
import { isSupabaseConfigured } from '@/lib/supabase/config';

const HOW_IT_WORKS: ReadonlyArray<{
  title: MessageKey;
  description: MessageKey;
  number: string;
}> = [
  {
    number: '1',
    title: 'home.how.1.title',
    description: 'home.how.1.description',
  },
  {
    number: '2',
    title: 'home.how.2.title',
    description: 'home.how.2.description',
  },
  {
    number: '3',
    title: 'home.how.3.title',
    description: 'home.how.3.description',
  },
];

const FAQ: ReadonlyArray<{ question: MessageKey; answer: MessageKey }> = [
  { question: 'home.faq.q1', answer: 'home.faq.a1' },
  { question: 'home.faq.q2', answer: 'home.faq.a2' },
  { question: 'home.faq.q3', answer: 'home.faq.a3' },
  { question: 'home.faq.q4', answer: 'home.faq.a4' },
  { question: 'home.faq.q5', answer: 'home.faq.a5' },
];

function FaqJsonLd() {
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: messages[item.question],
      acceptedAnswer: { '@type': 'Answer', text: messages[item.answer] },
    })),
  }).replace(/</g, '\\u003c');

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

async function RecentProjects() {
  if (!isSupabaseConfigured()) return null;
  // La session est lue par requête : io() exclut ce bloc du prerender.
  await io();
  const ctx = await getServerAuth();
  if (!ctx) return null;

  let projects;
  try {
    projects = await listProjects(ctx);
  } catch {
    return null;
  }
  if (projects.length === 0) return null;

  return (
    <section className="space-y-4" aria-labelledby="home-recent-title">
      <div className="flex items-center justify-between gap-4">
        <h2 id="home-recent-title" className="text-2xl font-bold text-ink">
          {messages['home.resume.title']}
        </h2>
        <Link
          href="/editeur?tab=projects"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {messages['home.resume.all']} <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
        {projects.slice(0, 6).map((project) => (
          <li key={project.id} className="w-40 shrink-0 snap-start sm:w-50">
            <Link
              href={`/editeur?p=${project.id}`}
              className="block overflow-hidden rounded-xl border border-line bg-surface shadow-e1 hover:shadow-e2"
            >
              <div className="aspect-square bg-gray-100">
                {project.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={buildThumbnailPath(project.id)}
                    alt=""
                    loading="lazy"
                    className="size-full object-contain"
                  />
                ) : (
                  <span className="grid size-full place-items-center text-muted">
                    <ImageIcon aria-hidden="true" className="size-7" />
                  </span>
                )}
              </div>
              <p className="truncate px-2 py-2 text-sm font-medium text-ink">{project.title}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function HomeTemplates({ type }: { type: 'meme' | 'sticker' }) {
  let templates: TemplateItem[];
  try {
    const page = await listTemplatePage({
      type,
      category: null,
      q: null,
      sort: 'recent',
      page: 1,
      pageSize: 12,
    });
    templates = page.items;
  } catch {
    templates = [];
  }

  if (templates.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-surface p-6 text-sm text-muted">
        {type === 'sticker'
          ? messages['home.stickers.empty']
          : messages['library.noTemplates']}
      </p>
    );
  }

  if (type === 'sticker') {
    return (
      <ul className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-6">
        {templates.slice(0, 12).map((template) => (
          <li key={template.id}>
            <TemplateCard template={template} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
      {templates.slice(0, 12).map((template) => (
        <li key={template.id} className="w-56 shrink-0 snap-start sm:w-64">
          <TemplateCard template={template} />
        </li>
      ))}
    </ul>
  );
}

function SectionHeading({
  id,
  title,
  href,
  description,
}: {
  id: string;
  title: string;
  href?: string;
  description?: string;
}) {
  return (
    <div className="space-y-1">
      <h2 id={id} className="text-2xl font-bold text-ink">
        {title}
      </h2>
      {description ? <p className="text-base text-muted">{description}</p> : null}
      {href ? (
        <Link
          href={href}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {messages['common.showAll']} <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-x-hidden">
      <FaqJsonLd />

      <section className="bg-gradient-to-b from-brand-50 to-app px-4 py-8 text-center sm:py-16">
        <div className="mx-auto max-w-[820px]">
          <h1 className="text-3xl font-bold tracking-display text-ink sm:text-5xl">
            {messages['home.hero.title']}
          </h1>
          <p className="mx-auto mt-4 max-w-[600px] text-md text-muted sm:text-lg">
            {messages['home.hero.subtitle']}
          </p>

          <form
            data-testid="home-search"
            action="/modeles"
            method="get"
            role="search"
            className="mx-auto mt-8 flex h-12 max-w-[640px] items-center gap-2 rounded-full border border-line-strong bg-surface px-3 shadow-e1 sm:h-14"
          >
            <Search aria-hidden="true" className="size-5 shrink-0 text-muted" />
            <label htmlFor="home-template-search" className="sr-only">
              {messages['home.search.placeholder']}
            </label>
            <input
              id="home-template-search"
              name="q"
              type="search"
              placeholder={messages['home.search.placeholder']}
              className="h-11 min-w-0 flex-1 bg-transparent text-md text-ink outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              aria-label={messages['home.search.button']}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-brand hover:bg-primary-hover pointer-coarse:size-11"
            >
              <ArrowRight aria-hidden="true" className="size-5" />
            </button>
          </form>

          <div className="mt-10">
            <FormatShortcuts />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] space-y-10 px-4 py-10 sm:px-6 sm:py-16">
        <Suspense fallback={null}>
          <RecentProjects />
        </Suspense>

        <section className="space-y-4" aria-labelledby="home-templates-title">
          <SectionHeading
            id="home-templates-title"
            title={messages['home.templates.title']}
            href="/modeles"
          />
          <Suspense
            fallback={<p className="text-sm text-muted">{messages['library.loading']}</p>}
          >
            <HomeTemplates type="meme" />
          </Suspense>
        </section>

        <section className="space-y-4" aria-labelledby="home-stickers-title">
          <SectionHeading
            id="home-stickers-title"
            title={messages['home.stickers.title']}
            description={messages['home.stickers.subtitle']}
            href="/modeles?type=sticker"
          />
          <Suspense
            fallback={<p className="text-sm text-muted">{messages['library.loading']}</p>}
          >
            <HomeTemplates type="sticker" />
          </Suspense>
        </section>

        <section className="space-y-4" aria-labelledby="home-how-title">
          <h2 id="home-how-title" className="text-2xl font-bold text-ink">
            {messages['home.how.title']}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <article key={item.title} className="space-y-3 rounded-2xl border border-line bg-surface p-6">
                <span className="grid size-10 place-items-center rounded-full bg-primary-tint text-brand-700">
                  {item.number}
                </span>
                <h3 className="text-lg font-semibold text-ink">{messages[item.title]}</h3>
                <p className="text-base text-muted">{messages[item.description]}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="space-y-4" aria-labelledby="home-faq-title">
          <h2 id="home-faq-title" className="text-2xl font-bold text-ink">
            {messages['home.faq.title']}
          </h2>
          <FaqAccordion />
        </section>
      </div>
    </main>
  );
}
