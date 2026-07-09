import { createClient, OAuthStrategy } from "@wix/sdk";
import { currentCart } from "@wix/ecom";
import { redirects } from "@wix/redirects";

// Public OAuth client id (== the app id in wix.config.json) — not a secret.
const CLIENT_ID = "d05ec141-d78a-45b1-9a03-5299c791aef8";
const COOKIE = "petal_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

// The cart is a per-VISITOR resource. Managed-Astro's ambient (server) auth is
// site-scoped and does NOT persist a visitor session across requests, so cart
// operations run on a browser client whose visitor tokens we persist in a cookie —
// that keeps the same cart across page navigations.

function readTokens(): any | undefined {
  if (typeof document === "undefined") return undefined;
  const m = document.cookie.match(/(?:^|;\s*)petal_session=([^;]+)/);
  if (!m) return undefined;
  try {
    return JSON.parse(decodeURIComponent(m[1]));
  } catch {
    return undefined;
  }
}

function saveTokens(tokens: any) {
  if (!tokens || typeof document === "undefined") return;
  document.cookie = `${COOKIE}=${encodeURIComponent(
    JSON.stringify(tokens)
  )}; path=/; max-age=${MAX_AGE}; SameSite=Lax`;
}

let _client: ReturnType<typeof createClient> | null = null;

export function wixClient() {
  if (_client) return _client as any;
  _client = createClient({
    modules: { currentCart, redirects },
    auth: OAuthStrategy({ clientId: CLIENT_ID, tokens: readTokens() }),
  });
  return _client as any;
}

/** Persist the current visitor tokens so the cart survives navigation/reload. */
export function persist() {
  try {
    saveTokens((_client as any)?.auth?.getTokens?.());
  } catch {
    /* ignore */
  }
}

export { currentCart };
