type EmptyStateProps = {
  title: string;
  description: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="rounded-[2rem] border border-dashed border-outline-variant bg-white/60 px-6 py-12 text-center shadow-glass">
      <h3 className="text-2xl font-bold text-on-surface">{title}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-on-surface-variant">
        {description}
      </p>
    </div>
  );
}
