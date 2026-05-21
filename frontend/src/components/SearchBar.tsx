type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  inputId?: string;
};

export function SearchBar({
  query,
  onQueryChange,
  className = "",
  placeholder = "Search experiences...",
  inputId,
}: SearchBarProps) {
  return (
    <label
      className={[
        "flex items-center gap-3 rounded-2xl border border-white/50 bg-white/70 px-4 py-3 shadow-glass",
        className,
      ].join(" ")}
    >
      <span className="text-sm font-medium text-on-surface-variant">Search</span>
      <input
        id={inputId}
        className="w-full border-none bg-transparent text-sm outline-none placeholder:text-outline"
        placeholder={placeholder}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
    </label>
  );
}
