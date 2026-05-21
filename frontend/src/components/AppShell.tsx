import type { PropsWithChildren, ReactNode } from "react";

type AppShellProps = PropsWithChildren<{
  topNav: ReactNode;
  sideNav?: ReactNode;
  bottomNav: ReactNode;
  footer?: ReactNode;
}>;

export function AppShell({ topNav, sideNav, bottomNav, footer, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      {topNav}
      <div className="flex min-h-screen min-w-0 pt-20">
        {sideNav}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="min-w-0 overflow-x-hidden flex-1 bg-background py-10 pb-28 md:px-12 md:pb-10">
            {children}
          </main>
          {footer}
        </div>
      </div>
      {bottomNav}
    </div>
  );
}
