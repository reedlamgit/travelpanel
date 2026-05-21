type ResultsSummaryProps = {
  total: number;
  query?: string;
  categoryLabels?: string[];
  shop?: string;
  countryLabel?: string;
  regionLabel?: string;
  districtLabel?: string;
};

export function ResultsSummary({
  total,
  query,
  categoryLabels = [],
  shop,
  countryLabel,
  regionLabel,
  districtLabel,
}: ResultsSummaryProps) {
  const activeFilters = [
    query ? `Search: ${query}` : "",
    categoryLabels.length > 0 ? `Collections: ${categoryLabels.join(", ")}` : "",
    shop ? `Shop: ${shop}` : "",
    countryLabel ? `Country: ${countryLabel}` : "",
    regionLabel ? `Region: ${regionLabel}` : "",
    districtLabel ? `District: ${districtLabel}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          Recommendation archive
        </p>
        <h3 className="mt-2 text-2xl font-bold tracking-tight text-on-surface">
          {total} result{total === 1 ? "" : "s"}
        </h3>
      </div>
      <div className="max-w-2xl">
        <p className="text-sm text-on-surface-variant">
          {activeFilters || "Showing all curated recommendations across the current collection set."}
        </p>
      </div>
    </div>
  );
}
