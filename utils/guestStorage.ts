import type { CartLineInput, ProductCard } from "@/types/models";

/**
 * Guest cart and wishlist live in localStorage until the shopper signs in,
 * then they are merged into the account (POST /cart/merge, /wishlist/merge) and cleared.
 */
const KEYS = { CART: "scentora_guest_cart_v2", WISHLIST: "scentora_guest_wishlist_v2" } as const;
const MAX_QUANTITY_PER_LINE = 10;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (private mode): the cart still works for this page view.
  }
}

export const guestCart = {
  read: () => read<CartLineInput[]>(KEYS.CART, []),
  write: (lines: CartLineInput[]) => write(KEYS.CART, lines),
  clear: () => write(KEYS.CART, []),
  add(variantId: string, quantity: number) {
    const lines = guestCart.read();
    const existing = lines.find((l) => l.variant_id === variantId);
    if (existing) existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY_PER_LINE);
    else lines.push({ variant_id: variantId, quantity: Math.min(quantity, MAX_QUANTITY_PER_LINE) });
    guestCart.write(lines);
    return lines;
  },
  set(variantId: string, quantity: number) {
    const lines = guestCart.read().map((l) => (l.variant_id === variantId ? { ...l, quantity: Math.min(quantity, MAX_QUANTITY_PER_LINE) } : l));
    guestCart.write(lines);
    return lines;
  },
  remove(variantId: string) {
    const lines = guestCart.read().filter((l) => l.variant_id !== variantId);
    guestCart.write(lines);
    return lines;
  },
};

/** Guests keep product card snapshots so the wishlist page can render without an API call. */
export const guestWishlist = {
  read: () => read<ProductCard[]>(KEYS.WISHLIST, []),
  clear: () => write(KEYS.WISHLIST, []),
  add(product: ProductCard) {
    const items = guestWishlist.read().filter((p) => p.id !== product.id);
    const next = [product, ...items];
    write(KEYS.WISHLIST, next);
    return next;
  },
  remove(productId: string) {
    const next = guestWishlist.read().filter((p) => p.id !== productId);
    write(KEYS.WISHLIST, next);
    return next;
  },
};
