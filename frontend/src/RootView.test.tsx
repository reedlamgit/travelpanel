import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./hooks/useTravelItems", () => ({
  useTravelItem: () => ({
    data: {
      id: 1,
      name: "Shared Item",
      category_raw: "美食料理",
      category_normalized: "food-dining",
      price: "100",
      remark: "Loaded from detail route",
      shop_name: "Route Shop",
      source: "1",
      ytlink: "https://www.youtube.com/watch?v=demo",
      thumbnail_url: "https://example.com/thumb.jpg",
      is_favorited: false,
    },
    isLoading: false,
    isError: false,
  }),
  useFilterMetadata: () => ({ data: undefined }),
  useTravelItems: () => ({ data: undefined }),
}));

import { RootView } from "./RootView";

describe("RootView", () => {
  afterEach(() => {
    window.history.pushState({}, "", "/");
  });

  it("renders the item detail page for /items/:id", () => {
    window.history.pushState({}, "", "/items/1");

    render(
      <QueryClientProvider client={new QueryClient()}>
        <RootView />
      </QueryClientProvider>,
    );

    expect(screen.getByText("Shared Item")).toBeInTheDocument();
    expect(screen.getByText("Loaded from detail route")).toBeInTheDocument();
  });
});
