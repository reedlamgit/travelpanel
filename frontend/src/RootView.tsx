import { useEffect, useState } from "react";

import { AdminApp } from "./admin/AdminApp";
import { App } from "./App";
import { ItemDetailPage } from "./pages/ItemDetailPage";

function normalizePathname(pathname: string) {
  if (!pathname) return "/";
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function parseItemPath(pathname: string): number | null {
  const match = normalizePathname(pathname).match(/^\/items\/(\d+)$/);
  if (!match) return null;
  return Number(match[1]);
}

export function RootView() {
  const [pathname, setPathname] = useState(() => normalizePathname(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => setPathname(normalizePathname(window.location.pathname));
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  if (pathname.startsWith("/admin")) {
    return <AdminApp />;
  }

  const itemId = parseItemPath(pathname);
  if (itemId !== null) {
    return <ItemDetailPage itemId={itemId} />;
  }

  return <App />;
}
