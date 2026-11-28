export function LibraryHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="space-y-3">
      <p className="text-xs uppercase tracking-widest text-violet-300">{eyebrow}</p>
      <h1 className="text-4xl font-bold text-white">{title}</h1>
      <p className="max-w-2xl text-sm text-slate-300">{description}</p>
    </header>
  );
}
