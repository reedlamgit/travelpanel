type ShopFilterProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

export function ShopFilter({ value, onChange, className = "" }: ShopFilterProps) {
  return (
    <label
      className={[
        "flex items-center gap-3 rounded-2xl border border-white/50 bg-white/70 px-4 py-3 shadow-glass",
        className,
      ].join(" ")}
    >
      <span className="text-sm font-medium text-on-surface-variant">Shop</span>
      <input
        className="w-full border-none bg-transparent text-sm outline-none placeholder:text-outline"
        placeholder="Filter by store or venue..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
