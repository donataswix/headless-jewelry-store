import { productsV3, readOnlyVariantsV3 } from "@wix/stores";
import { categories } from "@wix/categories";
import { imgSrc, price } from "./wix-img";

export const STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";
const STORES_TREE = { appNamespace: "@wix/stores" };

export type Card = {
  id: string;
  slug: string;
  name: string;
  priceText: string;
  compareText: string;
  img: string;
  inStock: boolean;
  plainDescription: string;
};

function toCard(p: any): Card {
  return {
    id: p._id,
    slug: p.slug,
    name: p.name,
    priceText: price(p?.actualPriceRange?.minValue?.amount),
    compareText: price(p?.compareAtPriceRange?.minValue?.amount),
    img: imgSrc(p?.media?.main, 700, 700),
    inStock: p?.inventory?.availabilityStatus !== "OUT_OF_STOCK",
    plainDescription: p?.plainDescription ?? "",
  };
}

/** All visible products (listing / home). */
export async function getAllProducts(limit = 100): Promise<Card[]> {
  try {
    const res = await productsV3.queryProducts().limit(limit).find();
    return (res.items ?? []).map(toCard);
  } catch (e) {
    console.error("getAllProducts failed", e);
    return [];
  }
}

/**
 * Products in a category, filtered on LIVE membership read at request time
 * (keyed on the stable categoryId, so owner-added products appear with no code change).
 *
 * NOTE: `searchProducts` category filtering returns nothing under managed-Astro's
 * ambient auth (works only with a visitor client). `getProduct(id, {fields:[DIRECT_CATEGORIES_INFO]})`
 * is the read that works here — so we list products live, then keep the ones whose
 * live category membership includes this categoryId.
 */
export async function getProductsByCategory(categoryId: string): Promise<Card[]> {
  try {
    const res = await productsV3.queryProducts().limit(100).find();
    const all = res.items ?? [];
    const enriched = await Promise.all(
      all.map(async (p: any) => {
        try {
          const g: any = await productsV3.getProduct(p._id, {
            fields: ["DIRECT_CATEGORIES_INFO"],
          } as any);
          // getProduct returns the product directly (not wrapped in `.product`).
          const prod = g?.product ?? g;
          const cats: string[] = (prod?.directCategoriesInfo?.categories ?? []).map(
            (c: any) => c._id
          );
          return cats.includes(categoryId) ? p : null;
        } catch {
          return null;
        }
      })
    );
    return enriched.filter(Boolean).map(toCard);
  } catch (e) {
    console.error("getProductsByCategory failed", e);
    return [];
  }
}

/**
 * One representative product image per category (for category cover tiles).
 * Lists products once, reads each product's live category membership, and picks
 * an image for each category it belongs to. Returns { categoryId: imageUrl }.
 */
export async function getCategoryCovers(): Promise<Record<string, string>> {
  try {
    const res = await productsV3.queryProducts().limit(100).find();
    const all = res.items ?? [];
    const covers: Record<string, string> = {};
    await Promise.all(
      all.map(async (p: any) => {
        const img = imgSrc(p?.media?.main, 900, 700);
        if (!img) return;
        try {
          const g: any = await productsV3.getProduct(p._id, {
            fields: ["DIRECT_CATEGORIES_INFO"],
          } as any);
          const prod = g?.product ?? g;
          for (const c of prod?.directCategoriesInfo?.categories ?? []) {
            if (c?._id && !covers[c._id]) covers[c._id] = img;
          }
        } catch {
          /* skip this product's membership */
        }
      })
    );
    return covers;
  } catch (e) {
    console.error("getCategoryCovers failed", e);
    return {};
  }
}

/** Live category list for the nav/rail. */
export async function getCategories(): Promise<{ id: string; name: string; slug: string }[]> {
  try {
    const res = await categories
      .queryCategories({ treeReference: STORES_TREE })
      .exists("name", true)
      .find();
    return (res.items ?? [])
      .map((c: any) => ({ id: c._id, name: c.name, slug: c.slug }))
      // Drop the auto-created root "All Products" category — the "All" chip covers it.
      .filter((c: any) => c.slug !== "all-products" && c.name !== "All Products");
  } catch (e) {
    console.error("getCategories failed", e);
    return [];
  }
}

/** Full product detail (raw) by slug. */
export async function getProductBySlug(slug: string): Promise<any | null> {
  try {
    const res = await productsV3.queryProducts().eq("slug", slug).limit(1).find();
    return res.items?.[0] ?? null;
  } catch (e) {
    console.error("getProductBySlug failed", e);
    return null;
  }
}

export type VariantOption = { name: string; value: string; variantId: string; inStock: boolean };

/**
 * Resolve variants for a product into selectable options for the add-to-cart UI.
 * Single-variant products come back as one option with an empty name.
 */
export async function getVariantOptions(productId: string): Promise<VariantOption[]> {
  try {
    const res = await readOnlyVariantsV3
      .queryVariants()
      .eq("productData.productId", productId)
      .find();
    const items = res.items ?? [];
    return items.map((v: any) => {
      const choice = v?.optionChoices?.[0]?.optionChoiceNames;
      return {
        name: choice?.optionName ?? "",
        value: choice?.choiceName ?? "",
        variantId: v.variantId ?? v._id,
        inStock: v?.inventoryStatus?.inStock !== false,
      };
    });
  } catch (e) {
    console.error("getVariantOptions failed", e);
    return [];
  }
}
