type HeroSectionProps = {
  sectionLabel?: string;
  activeLocation?: string;
  eyebrow?: string;
};

export function HeroSection({
  sectionLabel = "Global Archive",
  activeLocation = "All destinations",
  eyebrow = "Live Discovery Catalog",
}: HeroSectionProps) {
  return (
    <header id="discover" className="mb-12">
      <nav className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-outline">
        <span>{sectionLabel}</span>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary">{activeLocation}</span>
      </nav>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
        {eyebrow}
      </p>
      <h1 className="mb-4 text-5xl font-bold tracking-tighter text-on-surface md:text-6xl">
        Integrated Discovery
      </h1>
      <p className="max-w-2xl text-lg leading-relaxed text-on-surface-variant">
        Explore the catalog using the same unique location records returned by the database-backed
        filter metadata, with live results that stay aligned with the CMS inventory.
      </p>
    </header>
  );
}
