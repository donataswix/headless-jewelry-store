import { media } from "@wix/sdk";

/**
 * Resolve a Wix media value into a ready <img src>.
 * Handles both an already-absolute https URL and a `wix:image://` identifier.
 * `mediaMain` is typically `product.media.main` ({ image } or { url }).
 */
export function imgSrc(mediaMain: any, w = 700, h = 700): string {
  const v = mediaMain?.image ?? mediaMain?.url ?? mediaMain;
  if (!v) return "";
  if (typeof v === "string" && v.startsWith("wix:image://")) {
    return media.getScaledToFillImageUrl(v, w, h, {});
  }
  return typeof v === "string" ? v : (v.url ?? "");
}

/** Format a Wix money amount string into a display price. */
export function price(amount?: string | null): string {
  if (amount == null || amount === "") return "";
  const n = Number(amount);
  if (Number.isNaN(n)) return "";
  return "$" + n.toFixed(2);
}
