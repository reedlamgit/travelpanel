export function Footer() {
  return (
    <footer className="mt-20 grid w-full grid-cols-1 items-center gap-8 border-t border-slate-200/20 bg-slate-50 px-8 py-12 md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <div className="text-xl font-bold text-teal-800">Ethereal Traveler</div>
        <p className="max-w-sm font-['Plus_Jakarta_Sans'] text-xs leading-relaxed text-slate-400">
          © {new Date().getFullYear()} Ethereal Traveler. Designed for the Aerostatic Horizon. Seamless
          discovery through high-intent design.
        </p>
      </div>
      <div className="flex flex-wrap gap-8 md:justify-end">
        <a
          className="font-['Plus_Jakarta_Sans'] text-xs text-slate-400 transition-colors hover:text-teal-500"
          href="#"
        >
          Privacy Policy
        </a>
        <a
          className="font-['Plus_Jakarta_Sans'] text-xs text-slate-400 transition-colors hover:text-teal-500"
          href="#"
        >
          Terms of Service
        </a>
        <a
          className="font-['Plus_Jakarta_Sans'] text-xs text-slate-400 transition-colors hover:text-teal-500"
          href="#"
        >
          Press Kit
        </a>
        <a
          className="font-['Plus_Jakarta_Sans'] text-xs text-slate-400 transition-colors hover:text-teal-500"
          href="#"
        >
          Contact
        </a>
      </div>
    </footer>
  );
}
