type FilterOption = {
  slug: string;
  label: string;
  count: number;
};

type CategoryOption = {
  slug: string;
  label: string;
  count: number;
};

type BaseProps = {
  country: string;
  region: string;
  district: string;
  shop: string;
  countries: FilterOption[];
  regions: FilterOption[];
  districts: FilterOption[];
  onCountryChange: (value: string) => void;
  onRegionChange: (value: string) => void;
  onDistrictChange: (value: string) => void;
  onShopChange: (value: string) => void;
  onReset: () => void;
};

export function FloatingFilterBar({
  country,
  region,
  district,
  shop,
  countries,
  regions,
  districts,
  onCountryChange,
  onRegionChange,
  onDistrictChange,
  onShopChange,
  onReset,
  onOpenMobileFilters,
}: BaseProps & { onOpenMobileFilters: () => void }) {
  const hasActiveFilters = Boolean(country || region || district || shop);

  return (
    <section className="sticky top-24 z-30 mb-8">
      <div className="rounded-[2rem] border border-white/60 bg-white/80 p-3 shadow-[0_20px_40px_-18px_rgba(42,52,58,0.28)] backdrop-blur-xl">
        <div className="hidden items-center gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto]">
          <FilterSelect label="Country" options={countries} value={country} onChange={onCountryChange} />
          <FilterSelect label="Region" options={regions} value={region} onChange={onRegionChange} />
          <FilterSelect label="District" options={districts} value={district} onChange={onDistrictChange} />
          <FilterInput label="Shop" value={shop} onChange={onShopChange} />
          <button
            className="rounded-full border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition-colors hover:border-primary hover:text-primary"
            onClick={onReset}
            type="button"
          >
            Reset
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 lg:hidden">
          <div className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto">
            <SummaryChip label={country || "All Countries"} active={Boolean(country)} />
            <SummaryChip label={region || "All Regions"} active={Boolean(region)} />
            <SummaryChip label={district || "All Districts"} active={Boolean(district)} />
            <SummaryChip label={shop || "Any Shop"} active={Boolean(shop)} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {hasActiveFilters ? (
              <button
                className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                onClick={onReset}
                type="button"
              >
                Reset
              </button>
            ) : null}
            <button
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
              onClick={onOpenMobileFilters}
              type="button"
            >
              <span className="material-symbols-outlined text-base">tune</span>
              Filters
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FloatingCategoryPanel({
  isOpen,
  onToggle,
  onClose,
  options,
  selectedValues,
  onSelectOption,
  onClearAll,
}: {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  options: CategoryOption[];
  selectedValues: string[];
  onSelectOption: (value: string) => void;
  onClearAll: () => void;
}) {
  const hasSelections = selectedValues.length > 0;

  return (
    <>
      <div className="fixed bottom-36 right-4 z-40 hidden lg:block">
        <div className="relative">
          <button
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-[0_20px_35px_-18px_rgba(15,23,42,0.55)] transition-transform hover:-translate-y-0.5"
            onClick={onToggle}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">category</span>
            Category
          </button>
          {isOpen ? (
            <div className="absolute bottom-16 right-0 w-[340px] rounded-[1.75rem] border border-white/70 bg-white/95 p-5 shadow-[0_24px_48px_-20px_rgba(15,23,42,0.4)] backdrop-blur-xl">
              <Header onClose={onClose} title="Collections" />
              <CategoryIconMenu
                hasSelections={hasSelections}
                onClearAll={onClearAll}
                onSelectOption={onSelectOption}
                options={options}
                selectedValues={selectedValues}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="fixed left-4 top-32 z-40 lg:hidden">
        <div className="flex flex-col gap-3 rounded-[2rem] bg-white/88 p-2 shadow-[0_20px_35px_-18px_rgba(15,23,42,0.55)] backdrop-blur-xl">
          {options.map((option) => (
            <MobileCategoryIconButton
              key={option.slug}
              active={selectedValues.includes(option.slug)}
              icon={CATEGORY_ICONS[option.slug] ?? "category"}
              label={option.label}
              onClick={() => onSelectOption(option.slug)}
            />
          ))}
        </div>
      </div>

    </>
  );
}

export function MobileFilterSheet({
  isOpen,
  onClose,
  country,
  region,
  district,
  shop,
  countries,
  regions,
  districts,
  onCountryChange,
  onRegionChange,
  onDistrictChange,
  onShopChange,
  onReset,
}: BaseProps & { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button aria-label="Close filters" className="absolute inset-0 bg-slate-950/45" onClick={onClose} type="button" />
      <div className="absolute bottom-0 left-0 right-0 rounded-t-[2rem] bg-white p-5 pb-8 shadow-[0_-16px_48px_-24px_rgba(15,23,42,0.5)]">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200" />
        <Header onClose={onClose} title="Filter Results" />
        <div className="space-y-4">
          <FilterSelect label="Country" options={countries} value={country} onChange={onCountryChange} />
          <FilterSelect label="Region" options={regions} value={region} onChange={onRegionChange} />
          <FilterSelect label="District" options={districts} value={district} onChange={onDistrictChange} />
          <FilterInput label="Shop" value={shop} onChange={onShopChange} />
        </div>
        <div className="mt-5 flex gap-3">
          <button className="flex-1 rounded-full border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600" onClick={onReset} type="button">
            Reset
          </button>
          <button className="flex-1 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-on-primary" onClick={onClose} type="button">
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-slate-500">{title}</h3>
      <button className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900" onClick={onClose} type="button">
        <span className="material-symbols-outlined text-base">close</span>
      </button>
    </div>
  );
}

function FilterSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</span>
      <select
        className="w-full appearance-none rounded-[1.25rem] border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-primary"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">All {label}s</option>
        {options.map((option) => (
          <option key={option.slug} value={option.slug}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</span>
      <input
        className="w-full rounded-[1.25rem] border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-primary"
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by shop or venue"
        value={value}
      />
    </label>
  );
}

function SummaryChip({ label, active }: { label: string; active: boolean }) {
  return (
    <span className={["inline-flex shrink-0 items-center rounded-full px-3 py-2 text-xs font-semibold", active ? "bg-primary text-white" : "bg-slate-100 text-slate-500"].join(" ")}>
      {label}
    </span>
  );
}

const CATEGORY_ICONS: Record<string, string> = {
  "food-dining": "restaurant",
  "snacks-souvenirs": "shopping_bag",
  "fashion-apparel": "checkroom",
  "accessories-bags": "work",
  "beauty-wellness": "spa",
  "home-lifestyle": "chair",
  "attractions-experiences": "local_activity",
};

function CategoryIconMenu({
  options,
  selectedValues,
  onSelectOption,
  onClearAll,
  hasSelections,
}: {
  options: CategoryOption[];
  selectedValues: string[];
  onSelectOption: (value: string) => void;
  onClearAll: () => void;
  hasSelections: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <CategoryIconButton
        active={!hasSelections}
        icon="apps"
        label="All"
        meta={String(options.reduce((sum, option) => sum + option.count, 0))}
        onClick={onClearAll}
      />
      {options.map((option) => (
        <CategoryIconButton
          key={option.slug}
          active={selectedValues.includes(option.slug)}
          icon={CATEGORY_ICONS[option.slug] ?? "category"}
          label={option.label}
          meta={String(option.count)}
          onClick={() => onSelectOption(option.slug)}
        />
      ))}
    </div>
  );
}

function CategoryIconButton({
  active,
  icon,
  label,
  meta,
  onClick,
}: {
  active: boolean;
  icon: string;
  label: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "flex min-h-28 flex-col items-center justify-center gap-2 rounded-[1.5rem] border px-3 py-4 text-center transition-all duration-300",
        active
          ? "border-teal-700 bg-teal-700 text-white shadow-lg shadow-teal-900/15"
          : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700",
      ].join(" ")}
      onClick={onClick}
      type="button"
    >
      <span className="material-symbols-outlined text-[26px]">{icon}</span>
      <span className="text-xs font-semibold leading-tight">{label}</span>
      <span className={["text-[10px] font-bold uppercase tracking-[0.18em]", active ? "text-white/75" : "text-slate-400"].join(" ")}>
        {meta}
      </span>
    </button>
  );
}

function MobileCategoryIconButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className={[
        "inline-flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-300",
        active
          ? "border-teal-700 bg-teal-700 text-white shadow-md shadow-teal-900/20"
          : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700",
      ].join(" ")}
      onClick={onClick}
      type="button"
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  );
}
