import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import { App } from "./App";

const ITEMS = [
  {
    id: 1,
    name: "First item",
    category_raw: "美食料理",
    category_normalized: "food-dining",
    price: "100",
    remark: "First remark",
    shop_name: "Shop 1",
    source: "1",
    ytlink: "https://www.youtube.com/watch?v=one",
    thumbnail_url: "https://example.com/one.jpg",
    is_favorited: false,
  },
  {
    id: 2,
    name: "Second item",
    category_raw: "美食料理",
    category_normalized: "food-dining",
    price: "200",
    remark: "Second remark",
    shop_name: "Shop 2",
    source: "2",
    ytlink: "https://www.youtube.com/watch?v=two",
    thumbnail_url: "https://example.com/two.jpg",
    is_favorited: false,
  },
];

vi.mock("./hooks/useTravelItems", () => ({
  useFilterMetadata: () => ({
    data: {
      categories: [],
      countries: [],
      regions: [],
      districts: [],
    },
  }),
  useTravelItems: () => ({
    data: { items: ITEMS, total: ITEMS.length, page: 1, size: 12 },
    isLoading: false,
    isError: false,
    isFetching: false,
  }),
}));

vi.mock("./hooks/useInfiniteItems", () => ({
  useInfiniteItems: () => ({
    data: {
      pages: [{ items: ITEMS, total: ITEMS.length, page: 1, size: 12 }],
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
  }),
}));

vi.mock("./hooks/useScrollTrigger", () => ({
  useScrollTrigger: () => ({ current: null }),
}));

describe("App", () => {
  const originalInnerWidth = window.innerWidth;
  const originalRequestAnimationFrame = window.requestAnimationFrame;
  const originalCancelAnimationFrame = window.cancelAnimationFrame;
  const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
  const scrolledItemIds: string[] = [];

  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 375,
    });
    window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    }) as typeof window.requestAnimationFrame;
    window.cancelAnimationFrame = (() => undefined) as typeof window.cancelAnimationFrame;
    HTMLElement.prototype.scrollIntoView = function scrollIntoView() {
      scrolledItemIds.push((this as HTMLElement).dataset.itemId ?? "");
    };
  });

  afterEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: originalInnerWidth,
    });
    window.requestAnimationFrame = originalRequestAnimationFrame;
    window.cancelAnimationFrame = originalCancelAnimationFrame;
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    scrolledItemIds.length = 0;
  });

  it("keeps the same visible item in view when toggling grid and list on mobile", () => {
    const { container } = render(<App />);

    const firstCard = container.querySelector<HTMLElement>('[data-item-id="1"]');
    const secondCard = container.querySelector<HTMLElement>('[data-item-id="2"]');

    expect(firstCard).not.toBeNull();
    expect(secondCard).not.toBeNull();

    Object.defineProperty(firstCard!, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        top: -200,
        bottom: -20,
        height: 180,
      }),
    });
    Object.defineProperty(secondCard!, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        top: 150,
        bottom: 450,
        height: 300,
      }),
    });

    fireEvent.click(screen.getByRole("button", { name: /toggle thumbnail grid view/i }));

    expect(scrolledItemIds).toContain("2");
  });
});
