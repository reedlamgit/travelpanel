import type {
  AdminDashboardStats,
  AdminItemPayload,
  AdminItemUpdatePayload,
  AdminProfile,
  AdminTokenResponse,
  BulkUploadDelimiter,
  BulkUploadResponse,
  ThumbnailUploadResponse,
  YouTubeIntakeImportResponse,
  YouTubeIntakeItem,
  YouTubeIntakeListResponse,
  YouTubeIntakePayload,
  YouTubeIntakeUpdatePayload,
} from "../types/admin";
import type { TravelItem } from "../types/api";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim();
const ADMIN_TOKEN_STORAGE_KEY = "travelpanel.admin.token";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  token?: string;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function buildUrl(path: string) {
  return API_BASE_URL ? new URL(path, API_BASE_URL) : new URL(path, window.location.origin);
}

async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: options.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const message =
      typeof payload?.detail === "string"
        ? payload.detail
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function requestFormData<T>(path: string, formData: FormData, token: string): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const message =
      typeof payload?.detail === "string"
        ? payload.detail
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return response.json() as Promise<T>;
}

export function getStoredAdminToken() {
  return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
}

export function storeAdminToken(token: string) {
  window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
}

export function clearStoredAdminToken() {
  window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
}

export async function loginAdmin(email: string, password: string): Promise<AdminTokenResponse> {
  return requestJson<AdminTokenResponse>("/api/admin/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export async function fetchAdminProfile(token: string): Promise<AdminProfile> {
  return requestJson<AdminProfile>("/api/admin/auth/me", { token });
}

export async function fetchAdminStats(token: string): Promise<AdminDashboardStats> {
  return requestJson<AdminDashboardStats>("/api/admin/stats", { token });
}

export async function createAdminItem(
  token: string,
  payload: AdminItemPayload,
): Promise<TravelItem> {
  return requestJson<TravelItem>("/api/admin/items", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function updateAdminItem(
  token: string,
  itemId: number,
  payload: AdminItemUpdatePayload,
): Promise<TravelItem> {
  return requestJson<TravelItem>(`/api/admin/items/${itemId}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export async function deleteAdminItem(token: string, itemId: number): Promise<void> {
  return requestJson<void>(`/api/admin/items/${itemId}`, {
    method: "DELETE",
    token,
  });
}

export async function bulkDeleteAdminItems(token: string, itemIds: number[]): Promise<number> {
  const result = await requestJson<{ deleted_count: number }>("/api/admin/items/bulk-delete", {
    method: "POST",
    token,
    body: { item_ids: itemIds },
  });
  return result.deleted_count;
}

export async function bulkUploadAdmin(
  token: string,
  rawText: string,
  delimiter: BulkUploadDelimiter,
): Promise<BulkUploadResponse> {
  return requestJson<BulkUploadResponse>("/api/admin/upload", {
    method: "POST",
    token,
    body: {
      raw_text: rawText,
      delimiter,
    },
  });
}

export async function uploadAdminThumbnail(
  token: string,
  file: File,
): Promise<ThumbnailUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return requestFormData<ThumbnailUploadResponse>("/api/admin/thumbnails", formData, token);
}

export async function uploadItemThumbnail(
  token: string,
  itemId: number,
  file: File,
): Promise<TravelItem> {
  const formData = new FormData();
  formData.append("file", file);
  return requestFormData<TravelItem>(`/api/admin/items/${itemId}/thumbnail`, formData, token);
}

export async function importYouTubeIntake(
  token: string,
  url: string,
  maxResults = 50,
): Promise<YouTubeIntakeImportResponse> {
  return requestJson<YouTubeIntakeImportResponse>("/api/admin/youtube-intake/import", {
    method: "POST",
    token,
    body: { url, max_results: maxResults },
  });
}

export async function fetchYouTubeIntakeItems(
  token: string,
  params: {
    q?: string;
    use_in_platform?: boolean | null;
    page?: number;
    size?: number;
  } = {},
): Promise<YouTubeIntakeListResponse> {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set("q", params.q);
  if (typeof params.use_in_platform === "boolean") {
    searchParams.set("use_in_platform", String(params.use_in_platform));
  }
  if (params.page) searchParams.set("page", String(params.page));
  if (params.size) searchParams.set("size", String(params.size));
  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return requestJson<YouTubeIntakeListResponse>(`/api/admin/youtube-intake/items${suffix}`, {
    token,
  });
}

export async function createYouTubeIntakeItem(
  token: string,
  payload: YouTubeIntakePayload,
): Promise<YouTubeIntakeItem> {
  return requestJson<YouTubeIntakeItem>("/api/admin/youtube-intake/items", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function updateYouTubeIntakeItem(
  token: string,
  itemId: number,
  payload: YouTubeIntakeUpdatePayload,
): Promise<YouTubeIntakeItem> {
  return requestJson<YouTubeIntakeItem>(`/api/admin/youtube-intake/items/${itemId}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export async function deleteYouTubeIntakeItem(token: string, itemId: number): Promise<void> {
  return requestJson<void>(`/api/admin/youtube-intake/items/${itemId}`, {
    method: "DELETE",
    token,
  });
}

// ────────────────────── Taxonomy (Region / Category / District) ──────────────────────

export type TaxonomyValue = {
  id: number;
  label: string;
  item_count: number;
};

export type UnmappedValue = {
  raw_value: string;
  count: number;
};

export type TaxonomyListResponse = {
  field_type: string;
  values: TaxonomyValue[];
  unmapped: UnmappedValue[];
};

export async function fetchTaxonomy(
  token: string,
  fieldType: string,
): Promise<TaxonomyListResponse> {
  return requestJson<TaxonomyListResponse>(`/api/admin/taxonomy/${fieldType}`, {
    method: "GET",
    token,
  });
}

export async function createTaxonomyLabel(
  token: string,
  fieldType: string,
  label: string,
): Promise<TaxonomyValue> {
  return requestJson<TaxonomyValue>(`/api/admin/taxonomy/${fieldType}`, {
    method: "POST",
    token,
    body: { label },
  });
}

export async function renameTaxonomyLabel(
  token: string,
  fieldType: string,
  valueId: number,
  newLabel: string,
): Promise<{ updated_count: number }> {
  return requestJson<{ updated_count: number }>(`/api/admin/taxonomy/${fieldType}/${valueId}`, {
    method: "PUT",
    token,
    body: { new_label: newLabel },
  });
}

export async function deleteTaxonomyLabel(
  token: string,
  fieldType: string,
  valueId: number,
): Promise<{ updated_count: number }> {
  return requestJson<{ updated_count: number }>(`/api/admin/taxonomy/${fieldType}/${valueId}`, {
    method: "DELETE",
    token,
  });
}

export async function mapTaxonomyValue(
  token: string,
  fieldType: string,
  rawValue: string,
  targetLabel: string,
): Promise<{ updated_count: number }> {
  return requestJson<{ updated_count: number }>(`/api/admin/taxonomy/${fieldType}/map`, {
    method: "POST",
    token,
    body: { raw_value: rawValue, target_label: targetLabel },
  });
}
