import type { TemplateItem } from '@/features/library/types';

export function TemplateCard({ template }: { template: TemplateItem }) {
  return (
    <li className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
      <div className="aspect-video bg-slate-950/70">
        {template.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={template.thumbnailUrl}
            alt={`Aperçu du modèle ${template.title}`}
            loading="lazy"
            className="size-full object-contain"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-xs uppercase tracking-widest text-slate-500">
            Sans aperçu
          </div>
        )}
      </div>
      <div className="space-y-1 p-4">
        <p className="text-xs uppercase tracking-widest text-violet-300">
          {template.type === 'meme' ? 'Modèle meme' : 'Modèle sticker'}
        </p>
        <h3 className="text-base font-semibold text-white">{template.title}</h3>
        {template.description ? (
          <p className="text-xs text-slate-400">{template.description}</p>
        ) : null}
      </div>
    </li>
  );
}
