import { useEffect, useState } from "react";
import { wixClient, persist } from "../lib/wix-client";

export default function CartBadge() {
  const [count, setCount] = useState(0);

  async function refresh() {
    try {
      const cart = await wixClient().currentCart.getCurrentCart();
      const c = (cart.lineItems ?? []).reduce((s: number, li: any) => s + (li.quantity || 0), 0);
      setCount(c);
    } catch {
      setCount(0);
    } finally {
      persist();
    }
  }

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("cart:updated", handler);
    return () => window.removeEventListener("cart:updated", handler);
  }, []);

  return (
    <a href="/cart" className="cart-link" aria-label="Cart">
      <span>Bag</span>
      {count > 0 && <span className="cart-count">{count}</span>}
    </a>
  );
}
