import Link from 'next/link';
import { message, messages } from '@/config/messages.fr.ts';
import type { TemplateItem } from '@/features/library/types';

export function TemplateCard({ template }: { template: TemplateItem }) {
  const ratio =
    template.width && template.height && template.height > 0
      ? `${template.width} / ${template.height}`
      : '1 / 1';

  return (
    <article className="group">
      <Link
        href={`/modeles/${template.slug}`}
        data-testid="template-card"
        className="block overflow-hidden rounded-xl border border-line bg-surface shadow-e1 transition-transform duration-100 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <div className="relative w-full bg-gray-100" style={{ aspectRatio: ratio }}>
          {template.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={template.thumbnailUrl}
              alt={message('gallery.preview', { title: template.title })}
              width={template.width ?? 512}
              height={template.height ?? 512}
              loading="lazy"
              className="size-full object-contain"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-xs uppercase tracking-widest text-muted">
              {messages['gallery.noPreview']}
            </div>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/60 to-transparent p-3 pt-10 md:block">
            <span
              data-testid="template-card-cta"
              className="inline-flex min-h-8 items-center rounded-md border border-white/40 px-3 text-sm font-medium text-white"
            >
              {messages['gallery.customize']}
            </span>
          </span>
        </div>
        <div className="space-y-1 p-3">
          <p className="text-xs uppercase tracking-widest text-primary">
            {template.type === 'meme'
              ? messages['gallery.type.meme']
              : messages['gallery.type.sticker']}
          </p>
          <h3 className="line-clamp-2 text-sm font-medium text-ink">{template.title}</h3>
        </div>
      </Link>
    </article>
  );
}
