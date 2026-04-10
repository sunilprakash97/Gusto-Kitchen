type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export function StaffPageHeader({ eyebrow, title, description }: Props) {
  return (
    <header className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
      {eyebrow ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800/90">{eyebrow}</p>
      ) : null}
      <h1 className="mt-1 break-words font-serif text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
        {title}
      </h1>
      {description ? (
        <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-stone-600">{description}</p>
      ) : null}
    </header>
  );
}
