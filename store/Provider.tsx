"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Provider } from "react-redux";
import { fetchCurrentCustomer, customerSignedOut } from "@/slice/AuthSlice";
import { fetchCart, resetCart } from "@/slice/CartSlice";
import { fetchCurrentStaff, staffSignedOut } from "@/slice/CmsAuthSlice";
import { fetchSiteSettings } from "@/slice/ContentSlice";
import { fetchWishlist, resetWishlist } from "@/slice/WishlistSlice";
import type { Portal } from "@/types/api";
import { SESSION_EXPIRED_EVENT } from "@/utils/proxyService";
import { type AppStore, makeStore } from "./index";

const ADMIN_PREFIX = "/admin";

/**
 * One store per browser tab (created lazily so server renders never share state).
 * On load it restores the session from the httpOnly cookies, then loads the bag and wishlist.
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState<AppStore>(makeStore);
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith(ADMIN_PREFIX) ?? false;

  useEffect(() => {
    const { dispatch } = store;
    // Session first, so cart/wishlist know whether to use the account or the guest storage.
    void dispatch(fetchCurrentCustomer()).finally(() => {
      void dispatch(fetchCart());
      void dispatch(fetchWishlist());
    });
    void dispatch(fetchSiteSettings());

    const onExpired = (event: Event) => {
      const portal = (event as CustomEvent<{ portal?: Portal }>).detail?.portal;
      if (portal === "cms") {
        dispatch(staffSignedOut());
        return;
      }
      dispatch(customerSignedOut());
      dispatch(resetCart());
      dispatch(resetWishlist());
      void dispatch(fetchCart());
      void dispatch(fetchWishlist());
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [store]);

  useEffect(() => {
    if (isAdmin && !store.getState().cmsAuth.isInitialized) void store.dispatch(fetchCurrentStaff());
  }, [isAdmin, store]);

  return <Provider store={store}>{children}</Provider>;
}
