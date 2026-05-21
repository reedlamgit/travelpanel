type SideNavOption = {
  slug: string;
  label: string;
  count: number;
};

type SideNavProps = {
  title?: string;
  options: SideNavOption[];
  selectedValue: string;
  onSelectOption: (value: string) => void;
};

export function SideNav({
  title = "地區",
  options,
  selectedValue,
  onSelectOption,
}: SideNavProps) {
  return (
    <aside className="sticky top-20 hidden h-[calc(100vh-5rem)] w-64 flex-col bg-slate-50 pb-8 pt-8 font-['Plus_Jakarta_Sans'] text-sm font-medium uppercase tracking-widest lg:flex">
      <div className="mb-8 px-8">
        <h2 className="text-lg font-bold tracking-tight text-teal-700 normal-case">{title}</h2>
      </div>
      <div className="flex flex-col space-y-1">
        <button
          className={[
            "flex items-center justify-between gap-4 px-8 py-3 text-left transition-transform duration-200",
            selectedValue === ""
              ? "rounded-l-full bg-white text-teal-700 shadow-sm"
              : "text-slate-400 hover:translate-x-1 hover:text-teal-600",
          ].join(" ")}
          onClick={() => onSelectOption("")}
          type="button"
        >
          <span className="flex items-center gap-4">
            <span className="material-symbols-outlined">public</span>
            All
          </span>
        </button>
        {options.map((option) => (
          <button
            key={option.slug}
            className={[
              "flex items-center justify-between gap-4 px-8 py-3 text-left transition-transform duration-200",
              selectedValue === option.slug
                ? "rounded-l-full bg-white text-teal-700 shadow-sm"
                : "text-slate-400 hover:translate-x-1 hover:text-teal-600",
            ].join(" ")}
            onClick={() => onSelectOption(option.slug)}
            type="button"
          >
            <span className="flex items-center gap-4">
              <span className="material-symbols-outlined">explore</span>
              <span>{option.label}</span>
            </span>
            <span className="text-[10px] text-outline">({option.count})</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
