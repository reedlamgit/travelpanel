import { useEffect, useState } from "react";

import {
  clearStoredAdminToken,
  getStoredAdminToken,
  storeAdminToken,
} from "../lib/adminApi";
import { AdminLoginPage } from "./AdminLoginPage";
import { AdminManagePage } from "./AdminManagePage";
import { AdminTaxonomyPage } from "./AdminTaxonomyPage";
import { AdminUploadPage } from "./AdminUploadPage";
import { AdminYouTubeIntakePage } from "./AdminYouTubeIntakePage";

function normalizeAdminPath(pathname: string) {
  if (!pathname) {
    return "/admin/login";
  }

  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function redirectTo(path: string) {
  window.location.replace(path);
}

export function AdminApp() {
  const [token, setToken] = useState(() => getStoredAdminToken());
  const adminPath = normalizeAdminPath(window.location.pathname);

  useEffect(() => {
    if (adminPath === "/admin") {
      redirectTo(token ? "/admin/manage" : "/admin/login");
    }
  }, [adminPath, token]);

  function handleAuthenticated(nextToken: string) {
    storeAdminToken(nextToken);
    setToken(nextToken);
    window.location.assign("/admin/manage");
  }

  function handleLogout() {
    clearStoredAdminToken();
    setToken(null);
    window.location.assign("/admin/login");
  }

  if (adminPath === "/admin") {
    return null;
  }

  if (adminPath === "/admin/login") {
    return <AdminLoginPage onAuthenticated={handleAuthenticated} />;
  }

  if (!token) {
    return <AdminLoginPage onAuthenticated={handleAuthenticated} />;
  }

  if (adminPath === "/admin/manage") {
    return <AdminManagePage onLogout={handleLogout} token={token} />;
  }

  if (adminPath === "/admin/upload") {
    return <AdminUploadPage onLogout={handleLogout} token={token} />;
  }

  if (adminPath === "/admin/youtube-intake") {
    return <AdminYouTubeIntakePage onLogout={handleLogout} token={token} />;
  }

  if (adminPath === "/admin/regions") {
    return <AdminTaxonomyPage fieldType="region" onLogout={handleLogout} token={token} />;
  }

  if (adminPath === "/admin/countries") {
    return <AdminTaxonomyPage fieldType="country" onLogout={handleLogout} token={token} />;
  }

  if (adminPath === "/admin/categories") {
    return <AdminTaxonomyPage fieldType="category" onLogout={handleLogout} token={token} />;
  }

  if (adminPath === "/admin/districts") {
    return <AdminTaxonomyPage fieldType="district" onLogout={handleLogout} token={token} />;
  }

  redirectTo("/admin/manage");
  return null;
}
