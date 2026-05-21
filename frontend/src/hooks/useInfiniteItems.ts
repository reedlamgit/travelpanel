import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchItems } from "../lib/api";
import { getMockItems } from "../lib/mockData";
import type { ItemQueryParams } from "../types/api";

const MOCKS_ENABLED = import.meta.env.VITE_ENABLE_MOCK_DATA === "true";

export function useInfiniteItems(params: Omit<ItemQueryParams, "page">) {
  return useInfiniteQuery({
    queryKey: ["items-infinite", params],
    queryFn: ({ pageParam = 1 }) =>
      MOCKS_ENABLED
        ? Promise.resolve(getMockItems({ ...params, page: pageParam }))
        : fetchItems({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const totalPages = Math.ceil(lastPage.total / lastPage.size);
      return lastPage.page < totalPages ? lastPage.page + 1 : undefined;
    },
    staleTime: 30_000,
  });
}
