import type {
  FilterMetadataResponse,
  ItemListResponse,
  ItemQueryParams,
  TravelItem,
} from "../types/api";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim();

function buildUrl(path: string, params?: Record<string, string | number | string[] | undefined>) {
  const url = API_BASE_URL
    ? new URL(path, API_BASE_URL)
    : new URL(path, window.location.origin);

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value
        .map((entry) => `${entry}`.trim())
        .filter(Boolean)
        .forEach((entry) => {
          url.searchParams.append(key, entry);
        });
      return;
    }

    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  return url;
}

async function requestJson<T>(
  path: string,
  params?: Record<string, string | number | string[] | undefined>,
): Promise<T> {
  const response = await fetch(buildUrl(path, params), {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function fetchItems(params: ItemQueryParams): Promise<ItemListResponse> {
  return requestJson<ItemListResponse>(
    "/api/items",
    params as Record<string, string | number | string[] | undefined>,
  );
}

export function fetchItem(itemId: number): Promise<TravelItem> {
  return requestJson<TravelItem>(`/api/items/${itemId}`);
}

export function fetchFilters(): Promise<FilterMetadataResponse> {
  return requestJson<FilterMetadataResponse>("/api/filters");
}

export async function toggleFavorite(itemId: number): Promise<{ status: string; is_favorited: boolean }> {
  const url = API_BASE_URL
    ? new URL(`/api/items/${itemId}/favorite`, API_BASE_URL)
    : new URL(`/api/items/${itemId}/favorite`, window.location.origin);

  const response = await fetch(url, {
    method: "POST",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}

export async function removeFavorite(itemId: number): Promise<{ status: string; is_favorited: boolean }> {
  const url = API_BASE_URL
    ? new URL(`/api/items/${itemId}/favorite`, API_BASE_URL)
    : new URL(`/api/items/${itemId}/favorite`, window.location.origin);

  const response = await fetch(url, {
    method: "DELETE",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}
