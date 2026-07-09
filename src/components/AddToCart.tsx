import { useMemo, useState } from "react";
import { wixClient, persist } from "../lib/wix-client";

const STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";

type Opt = { name: string; value: string; variantId: string; inStock: boolean };

export default function AddToCart({
  productId,
  options,
}: {
  productId: string;
  options: Opt[];
}) {
  // Named options (e.g. Ring Size) → a selector. Single unnamed variant → no selector.
  const hasChoices = options.length > 1 && options.some((o) => o.value);
  const optionName = options.find((o) => o.name)?.name ?? "Option";

  const [selected, setSelected] = useState<string>(
    hasChoices ? options.find((o) => o.inStock)?.variantId ?? options[0].variantId : options[0]?.variantId ?? ""
  );
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "adding" | "added" | "error">("idle");

  const current = useMemo(
    () => options.find((o) => o.variantId === selected) ?? options[0],
    [selected, options]
  );
  const soldOut = current ? !current.inStock : false;

  async function add() {
    if (soldOut) return;
    setState("adding");
    try {
      await wixClient().currentCart.addToCurrentCart({
        lineItems: [
          {
            quantity: qty,
            catalogReference: {
              catalogItemId: productId,
              appId: STORES_APP_ID,
              ...(selected ? { options: { variantId: selected } } : {}),
            },
          },
        ],
      });
      persist();
      window.dispatchEvent(new CustomEvent("cart:updated"));
      setState("added");
      setTimeout(() => setState("idle"), 2200);
    } catch {
      setState("error");
      setTimeout(() => setState("idle"), 2600);
    }
  }

  return (
    <div className="atc">
      {hasChoices && (
        <div className="atc-field">
          <label className="atc-label">{optionName}</label>
          <div className="atc-choices">
            {options.map((o) => (
              <button
                key={o.variantId}
                type="button"
                className={"swatch" + (o.variantId === selected ? " active" : "") + (o.inStock ? "" : " oos")}
                disabled={!o.inStock}
                onClick={() => setSelected(o.variantId)}
                title={o.inStock ? o.value : `${o.value} — sold out`}
              >
                {o.value}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="atc-row">
        <div className="qty">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">
            –
          </button>
          <span>{qty}</span>
          <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="Increase">
            +
          </button>
        </div>
        <button
          type="button"
          className="btn btn-primary atc-btn"
          onClick={add}
          disabled={state === "adding" || soldOut}
        >
          {soldOut
            ? "Sold out"
            : state === "adding"
            ? "Adding…"
            : state === "added"
            ? "Added to bag ✓"
            : state === "error"
            ? "Try again"
            : "Add to bag"}
        </button>
      </div>

      <style>{`
        .atc { display: flex; flex-direction: column; gap: 22px; margin-top: 6px; }
        .atc-label { display:block; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 2px; color: var(--ink); font-weight: 800; margin-bottom: 10px; }
        .atc-choices { display: flex; gap: 10px; flex-wrap: wrap; }
        .swatch {
          min-width: 48px; padding: 10px 16px; border-radius: 0; cursor: pointer;
          border: 2.5px solid var(--ink); background: #fff; font-weight: 800; color: var(--ink);
          transition: transform 0.12s ease, background 0.15s ease, color 0.15s ease; font-family: var(--font-body); font-size: 0.95rem;
        }
        .swatch:hover:not(:disabled) { transform: translateY(-2px); }
        .swatch.active { background: var(--accent); color: #fff; }
        .swatch.oos { opacity: 0.4; cursor: not-allowed; text-decoration: line-through; }
        .atc-row { display: flex; gap: 14px; align-items: stretch; flex-wrap: wrap; }
        .qty { display: flex; align-items: center; border: 2.5px solid var(--ink); border-radius: 0; background: #fff; overflow: hidden; }
        .qty button { width: 42px; height: 48px; border: none; background: transparent; font-size: 1.3rem; cursor: pointer; color: var(--ink); font-family: var(--font-body); }
        .qty button:hover { background: var(--cream-2); }
        .qty span { min-width: 34px; text-align: center; font-weight: 800; }
        .atc-btn { flex: 1; min-width: 190px; }
      `}</style>
    </div>
  );
}
