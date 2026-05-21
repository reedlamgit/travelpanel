import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ExperienceCard } from "./ExperienceCard";

const ITEM = {
  id: 42,
  name: "PDRN眼藥水 / 喝的PDRN",
  category_raw: "美妝保健",
  category_normalized: "beauty-wellness",
  price: "依藥局標價",
  remark: "韓國近期非常流行PDRN成分，藥局有中文人員，適合醫美保養族群。",
  shop_name: "Ready Young (藥局)",
  source: "1",
  ytlink: "https://www.youtube.com/watch?v=demo",
  thumbnail_url: "https://example.com/thumb.jpg",
  is_favorited: false,
};

describe("ExperienceCard", () => {
  it("copies item share text when native share is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<ExperienceCard item={ITEM} />);

    fireEvent.click(screen.getByRole("button", { name: /share pdrn/i }));

    expect(writeText).toHaveBeenCalledWith(
      [
        ITEM.name,
        ITEM.remark,
        `${window.location.origin}/items/${ITEM.id}`,
      ].join("\n"),
    );
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });
});
