type FilterChipOption = {
  slug: string;
  label: string;
  count: number;
};

type FilterChipsProps = {
  options: FilterChipOption[];
  selectedValues: string[];
  onToggleOption: (value: string) => void;
  onClearAll?: () => void;
  allLabel?: string;
};

export function FilterChips({
  options,
  selectedValues,
  onToggleOption,
  onClearAll,
  allLabel = "All Options",
}: FilterChipsProps) {
  const hasSelections = selectedValues.length > 0;

  return (
    <div className="mb-10 w-full overflow-hidden">
      <div className="no-scrollbar -mx-2 flex snap-x gap-3 overflow-x-auto px-2 pb-4">
        <Chip
          active={!hasSelections}
          label={allLabel}
          onClick={() => {
            onClearAll?.();
          }}
        />
        {options.map((option) => (
          <Chip
            key={option.slug}
            active={selectedValues.includes(option.slug)}
            label={option.label}
            meta={String(option.count)}
            onClick={() => onToggleOption(option.slug)}
          />
        ))}
      </div>
    </div>
  );
}

function Chip({
  active,
  label,
  meta,
  onClick,
}: {
  active: boolean;
  label: string;
  meta?: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "shrink-0 snap-start whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300",
        active
          ? "bg-teal-700 text-white shadow-md shadow-teal-900/20"
          : "border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700",
      ].join(" ")}
      onClick={onClick}
      type="button"
    >
      {label}
      {meta ? <span className="ml-2 text-[10px] opacity-75">({meta})</span> : null}
    </button>
  );
}
