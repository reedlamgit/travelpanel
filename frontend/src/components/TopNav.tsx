import type { ReactNode } from "react";

type TopNavProps = {
  searchSlot?: ReactNode;
  onMobileSearchClick?: () => void;
};

export function TopNav({ searchSlot, onMobileSearchClick }: TopNavProps) {
  return (
    <nav className="fixed inset-x-0 top-0 z-50 flex h-20 w-full max-w-none items-center gap-3 overflow-x-hidden bg-white/70 px-4 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)] backdrop-blur-xl md:gap-6 md:px-8">
      <div className="min-w-0 flex-1">
        <div className="truncate text-lg font-bold tracking-tighter text-teal-800 sm:text-2xl">
          Travel Panel
        </div>
      </div>
      <div className="hidden min-w-0 flex-1 items-center gap-8 tracking-tight lg:flex">
        <a className="border-b-2 border-teal-700 pb-1 text-teal-700" href="#discover">
          Discover
        </a>
        <a className="text-slate-500 transition-all duration-300 hover:text-teal-600" href="#collections">
          Collections
        </a>
        <a className="text-slate-500 transition-all duration-300 hover:text-teal-600" href="#results">
          Results
        </a>
        <a className="text-slate-500 transition-all duration-300 hover:text-teal-600" href="#saved">
          Favorites
        </a>
        <div className="min-w-0 flex-1">{searchSlot}</div>
      </div>
      <div className="shrink-0 flex items-center gap-2 sm:gap-4">
        <button
          className="rounded-full p-2 transition-all duration-300 hover:bg-slate-50/50 active:opacity-80 lg:hidden"
          onClick={onMobileSearchClick}
          type="button"
        >
          <span className="material-symbols-outlined text-slate-600">search</span>
        </button>
        <button className="scale-95 rounded-full p-2 transition-all duration-300 hover:bg-slate-50/50 active:opacity-80">
          <span className="material-symbols-outlined text-slate-600">notifications</span>
        </button>
        <button className="scale-95 rounded-full p-2 transition-all duration-300 hover:bg-slate-50/50 active:opacity-80">
          <span className="material-symbols-outlined text-slate-600">account_circle</span>
        </button>
      </div>
    </nav>
  );
}
