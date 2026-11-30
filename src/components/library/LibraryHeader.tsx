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
      <p className="text-xs uppercase tracking-widest text-primary">{eyebrow}</p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">{title}</h1>
      <p className="max-w-2xl text-base text-muted">{description}</p>
    </header>
  );
}
