import { useEffect, useState } from "react";
import { wixClient, persist, currentCart } from "../lib/wix-client";
import { imgSrc, price } from "../lib/wix-img";

type LineItem = { id: string; name: string; quantity: number; priceText: string; img: string };

export default function CartView() {
  const [items, setItems] = useState<LineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const cart = await wixClient().currentCart.getCurrentCart();
      setItems(
        (cart.lineItems ?? []).map((li: any) => ({
          id: li._id,
          name: li.productName?.original ?? "Item",
          quantity: li.quantity ?? 0,
          priceText: price(li.price?.amount),
          img: imgSrc(li.image, 240, 240),
        }))
      );
    } catch {
      setItems([]);
    } finally {
      persist();
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(lineItemId: string) {
    setBusy(true);
    try {
      await wixClient().currentCart.removeLineItemsFromCurrentCart([lineItemId]);
      persist();
      window.dispatchEvent(new CustomEvent("cart:updated"));
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function checkout() {
    setBusy(true);
    try {
      const client = wixClient();
      const checkout = await client.currentCart.createCheckoutFromCurrentCart({
        channelType: currentCart.ChannelType.WEB,
      });
      const origin = window.location.origin;
      const session = await client.redirects.createRedirectSession({
        ecomCheckout: { checkoutId: checkout.checkoutId },
        callbacks: { postFlowUrl: `${origin}/shop`, thankYouPageUrl: `${origin}/?ordered=1` },
      });
      persist();
      const url = session.redirectSession?.fullUrl;
      if (url) window.location.href = url;
      else setBusy(false);
    } catch {
      setBusy(false);
    }
  }

  const subtotal = items.reduce((s, li) => {
    const n = Number((li.priceText || "").replace("$", "")) * (li.quantity || 0);
    return s + (Number.isNaN(n) ? 0 : n);
  }, 0);

  if (loading) return <p className="cart-empty">Loading your bag…</p>;

  if (items.length === 0) {
    return (
      <div className="cart-empty">
        <p>Your bag is empty.</p>
        <a href="/shop" className="btn btn-primary">Browse the collection</a>
        <style>{emptyCss}</style>
      </div>
    );
  }

  return (
    <div className="cart-wrap">
      <div className="cart-items">
        {items.map((li) => (
          <div className="cart-item" key={li.id}>
            <div className="ci-media">
              {li.img ? <img src={li.img} alt={li.name} /> : <div className="ph-block" />}
            </div>
            <div className="ci-info">
              <span className="ci-name">{li.name}</span>
              <span className="ci-qty">Qty {li.quantity}</span>
            </div>
            <div className="ci-price">{li.priceText}</div>
            <button className="ci-remove" onClick={() => remove(li.id)} disabled={busy} aria-label="Remove">
              ✕
            </button>
          </div>
        ))}
      </div>

      <aside className="cart-summary">
        <h3>Order summary</h3>
        <div className="cs-row">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <p className="cs-note">Shipping &amp; taxes calculated at checkout.</p>
        <button className="btn btn-primary cs-btn" onClick={checkout} disabled={busy}>
          {busy ? "One moment…" : "Checkout"}
        </button>
        <a href="/shop" className="cs-continue">Continue shopping</a>
      </aside>

      <style>{`
        .cart-wrap { display: grid; grid-template-columns: 1.7fr 1fr; gap: 40px; align-items: start; }
        .cart-items { display: flex; flex-direction: column; gap: 16px; }
        .cart-item { display: grid; grid-template-columns: 88px 1fr auto auto; gap: 18px; align-items: center; background: #fff; border-radius: var(--radius-sm); padding: 14px; box-shadow: var(--shadow-soft); }
        .ci-media { width: 88px; height: 88px; border-radius: 10px; overflow: hidden; background: var(--cream-2); }
        .ci-media img { width: 100%; height: 100%; object-fit: cover; }
        .ci-media .ph-block { border-radius: 10px; }
        .ci-info { display: flex; flex-direction: column; gap: 4px; }
        .ci-name { font-family: var(--font-head); font-size: 1.2rem; }
        .ci-qty { color: var(--ink-soft); font-size: 0.9rem; }
        .ci-price { font-weight: 800; }
        .ci-remove { border: none; background: transparent; color: var(--ink-soft); cursor: pointer; font-size: 1rem; padding: 8px; }
        .ci-remove:hover { color: var(--accent-deep); }
        .cart-summary { background: #fff; border-radius: var(--radius); padding: 28px; box-shadow: var(--shadow-soft); position: sticky; top: 96px; }
        .cart-summary h3 { font-size: 1.5rem; }
        .cs-row { display: flex; justify-content: space-between; font-weight: 800; font-size: 1.1rem; margin: 14px 0 6px; }
        .cs-note { color: var(--ink-soft); font-size: 0.86rem; margin: 0 0 20px; }
        .cs-btn { width: 100%; }
        .cs-continue { display: block; text-align: center; margin-top: 14px; color: var(--ink-soft); font-weight: 600; font-size: 0.9rem; }
        .cs-continue:hover { color: var(--accent); }
        @media (max-width: 820px) { .cart-wrap { grid-template-columns: 1fr; } .cart-summary { position: static; } }
      `}</style>
    </div>
  );
}

const emptyCss = `
  .cart-empty { text-align: center; padding: 60px 0; color: var(--ink-soft); display: flex; flex-direction: column; align-items: center; gap: 20px; font-size: 1.1rem; }
`;
