import { useQuery } from "@tanstack/react-query";

import { fetchFilters, fetchItem, fetchItems } from "../lib/api";
import { getMockFilters, getMockItem, getMockItems } from "../lib/mockData";
import type { ItemQueryParams, TravelItem } from "../types/api";

const MOCKS_ENABLED = import.meta.env.VITE_ENABLE_MOCK_DATA === "true";

export function useTravelItems(params: ItemQueryParams) {
  return useQuery({
    queryKey: ["items", params],
    queryFn: () => (MOCKS_ENABLED ? Promise.resolve(getMockItems(params)) : fetchItems(params)),
    placeholderData: (previousData) => previousData,
    staleTime: 30_000,
  });
}

export function useTravelItem(itemId: number) {
  return useQuery<TravelItem | null>({
    queryKey: ["item", itemId],
    queryFn: () =>
      MOCKS_ENABLED ? Promise.resolve(getMockItem(itemId)) : fetchItem(itemId),
    staleTime: 30_000,
  });
}

export function useFilterMetadata() {
  return useQuery({
    queryKey: ["filters"],
    queryFn: () => (MOCKS_ENABLED ? Promise.resolve(getMockFilters()) : fetchFilters()),
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
  });
}
