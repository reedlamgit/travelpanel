import type { TravelItem } from "../types/api";

export type ShareOutcome = "shared" | "copied" | "cancelled";

function trimText(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export function buildItemPath(itemId: number): string {
  return `/items/${itemId}`;
}

export function buildAbsoluteItemUrl(itemId: number, origin = window.location.origin): string {
  return new URL(buildItemPath(itemId), origin).toString();
}

export function buildShareText(item: Pick<TravelItem, "id" | "name" | "remark">): string {
  return [trimText(item.name), trimText(item.remark), buildAbsoluteItemUrl(item.id)].join("\n");
}

export async function shareTravelItem(
  item: Pick<TravelItem, "id" | "name" | "remark">,
): Promise<ShareOutcome> {
  const url = buildAbsoluteItemUrl(item.id);
  const title = trimText(item.name);
  const description = trimText(item.remark);
  const fallbackText = [title, description, url].filter(Boolean).join("\n");

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title,
        text: description,
        url,
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(fallbackText);
    return "copied";
  }

  throw new Error("Sharing is not supported on this device.");
}
