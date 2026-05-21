import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FilterChips } from "./FilterChips";

describe("FilterChips", () => {
  it("emits the toggled category slug", () => {
    const onToggleOption = vi.fn();

    render(
      <FilterChips
        options={[
          {
            slug: "shibuya",
            label: "Shibuya",
            count: 12,
          },
        ]}
        selectedValues={[]}
        onToggleOption={onToggleOption}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Shibuya/i }));

    expect(onToggleOption).toHaveBeenCalledWith("shibuya");
  });
});
