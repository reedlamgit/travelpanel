import { describe, expect, it } from "vitest";

import { getMockFilters, getMockItems } from "./mockData";

describe("mockData helpers", () => {
  it("filters mock items by query, categories, and shop", () => {
    const response = getMockItems({
      q: "香氛",
      categories: ["beauty-wellness", "food-dining"],
      shop: "aesop",
      page: 1,
      size: 12,
    });

    expect(response.total).toBe(1);
    expect(response.items).toHaveLength(1);
    expect(response.items[0].name).toContain("Aesop");
  });

  it("supports the legacy single category param", () => {
    const response = getMockItems({
      category: "beauty-wellness",
      page: 1,
      size: 12,
    });

    expect(response.total).toBe(1);
    expect(response.items[0].category_normalized).toBe("beauty-wellness");
  });

  it("paginates filtered mock items", () => {
    const pageOne = getMockItems({ page: 1, size: 3 });
    const pageTwo = getMockItems({ page: 2, size: 3 });

    expect(pageOne.items).toHaveLength(3);
    expect(pageTwo.items).toHaveLength(3);
    expect(pageOne.items[0].id).not.toBe(pageTwo.items[0].id);
  });

  it("returns category counts derived from the mock dataset", () => {
    const filters = getMockFilters();
    const dining = filters.categories.find((category) => category.slug === "food-dining");
    const experiences = filters.categories.find(
      (category) => category.slug === "attractions-experiences",
    );

    expect(dining?.count).toBe(1);
    expect(experiences?.count).toBe(2);
  });
});
