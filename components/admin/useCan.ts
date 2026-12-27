"use client";

import { selectCan } from "@/slice/CmsAuthSlice";
import { useAppSelector } from "@/store/hooks";

/** What the signed-in staff member may do on a permission task: `const can = useCan("PRODUCTS")`. */
export function useCan(code: string) {
  return {
    view: useAppSelector((s) => selectCan(s, code, "view")),
    create: useAppSelector((s) => selectCan(s, code, "create")),
    update: useAppSelector((s) => selectCan(s, code, "update")),
    delete: useAppSelector((s) => selectCan(s, code, "delete")),
  };
}
