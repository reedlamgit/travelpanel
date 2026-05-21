type BottomNavProps = {
  hasSavedItems?: boolean;
};

export function BottomNav({ hasSavedItems = false }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-slate-100 bg-white/90 backdrop-blur-lg md:hidden">
      <a className="flex flex-col items-center gap-1 text-teal-700" href="#discover">
        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
          explore
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest">Explore</span>
      </a>
      <a className="flex flex-col items-center gap-1 text-slate-400" href="#search">
        <span className="material-symbols-outlined">search</span>
        <span className="text-[10px] font-bold uppercase tracking-widest">Search</span>
      </a>
      <a className="relative flex flex-col items-center gap-1 text-slate-400" href="#saved">
        <span className="material-symbols-outlined">favorite</span>
        <span className="text-[10px] font-bold uppercase tracking-widest">Saved</span>
        {hasSavedItems ? (
          <span className="absolute -right-2 top-0 h-2.5 w-2.5 rounded-full bg-rose-500" />
        ) : null}
      </a>
      <a className="flex flex-col items-center gap-1 text-slate-400" href="#profile">
        <span className="material-symbols-outlined">person</span>
        <span className="text-[10px] font-bold uppercase tracking-widest">Profile</span>
      </a>
    </nav>
  );
}
