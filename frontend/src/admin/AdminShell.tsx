import type { PropsWithChildren, ReactNode } from "react";

import type { AdminProfile } from "../types/admin";

type AdminSection =
  | "manage"
  | "upload"
  | "youtube-intake"
  | "regions"
  | "countries"
  | "categories"
  | "districts";

type AdminShellProps = PropsWithChildren<{
  activeSection: AdminSection;
  title: string;
  subtitle: string;
  profile?: AdminProfile;
  topActions?: ReactNode;
  onLogout: () => void;
}>;

const navItems = [
  {
    id: "upload" as const,
    href: "/admin/upload",
    label: "Upload Data",
    icon: "cloud_upload",
  },
  {
    id: "manage" as const,
    href: "/admin/manage",
    label: "Manage Content",
    icon: "edit_document",
  },
  {
    id: "youtube-intake" as const,
    href: "/admin/youtube-intake",
    label: "YouTube Intake",
    icon: "video_library",
  },
  {
    id: "regions" as const,
    href: "/admin/regions",
    label: "Regions",
    icon: "map",
  },
  {
    id: "countries" as const,
    href: "/admin/countries",
    label: "Countries",
    icon: "flag",
  },
  {
    id: "categories" as const,
    href: "/admin/categories",
    label: "Categories",
    icon: "category",
  },
  {
    id: "districts" as const,
    href: "/admin/districts",
    label: "Districts",
    icon: "location_city",
  },
];

function navClass(active: boolean) {
  return [
    "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200",
    active
      ? "bg-cyan-100/60 text-cyan-800 shadow-sm"
      : "text-slate-600 hover:translate-x-1 hover:text-cyan-700",
  ].join(" ");
}

export function AdminShell({
  activeSection,
  title,
  subtitle,
  profile,
  topActions,
  onLogout,
  children,
}: AdminShellProps) {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-outline-variant/10 bg-slate-50 px-4 py-6 lg:flex">
        <div className="mb-8 px-4">
          <h1 className="text-lg font-black text-cyan-900">Aero Admin</h1>
          <p className="text-xs font-medium tracking-wide text-slate-500">Discovery Portal</p>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <a key={item.id} className={navClass(item.id === activeSection)} href={item.href}>
              <span
                className="material-symbols-outlined"
                style={item.id === activeSection ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="mt-6 space-y-2 border-t border-outline-variant/10 pt-6">
          <div className="rounded-xl bg-white/70 px-4 py-3 shadow-glass">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-outline">Admin Session</p>
            <p className="mt-2 text-sm font-semibold text-on-surface">
              {profile?.email ?? "Loading profile..."}
            </p>
          </div>

          <a
            className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-600 transition-all duration-300 hover:translate-x-1 hover:text-cyan-700"
            href="http://localhost:8000/docs"
            rel="noreferrer"
            target="_blank"
          >
            <span className="material-symbols-outlined">help</span>
            <span>API Docs</span>
          </a>

          <button
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600 transition-all duration-300 hover:translate-x-1 hover:text-cyan-700"
            onClick={onLogout}
            type="button"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-outline-variant/10 bg-white/75 px-6 py-4 backdrop-blur-xl md:px-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
              Aero Canvas / Control Surface
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cyan-900">{title}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{subtitle}</p>
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-3 lg:w-auto">
            {topActions}
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-8 md:px-8">{children}</div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-outline-variant/10 bg-white/90 backdrop-blur-xl lg:hidden">
        {navItems.map((item) => (
          <a
            key={item.id}
            className={[
              "flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-widest",
              item.id === activeSection ? "text-cyan-800" : "text-slate-500",
            ].join(" ")}
            href={item.href}
          >
            <span
              className="material-symbols-outlined"
              style={item.id === activeSection ? { fontVariationSettings: "'FILL' 1" } : {}}
            >
              {item.icon}
            </span>
            <span>{item.label}</span>
          </a>
        ))}
        <button
          className="flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-slate-500"
          onClick={onLogout}
          type="button"
        >
          <span className="material-symbols-outlined">logout</span>
          <span>Logout</span>
        </button>
      </nav>
    </div>
  );
}
