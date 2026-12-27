"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AsyncThunkAction } from "@reduxjs/toolkit";
import { useAppDispatch } from "@/store/hooks";
import type { ListQuery, PaginationMeta } from "@/types/api";
import type { InfiniteScroll } from "./ui";

const SEARCH_DEBOUNCE_MS = 350;
const DEFAULT_LIMIT = 20;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any API thunk; its result is read from the slice
type ListThunk<Q> = (query: Q) => AsyncThunkAction<unknown, any, any>;

/**
 * Search + paging for a CMS list. `load(query)` must return the thunk to dispatch
 * (e.g. `(q) => fetchBrands(q)`). Re-dispatches page 1 when search or filters change.
 *
 * Infinite scroll: pass `more` (the slice's fetchMore thunk) and the list `meta`; then hand
 * the returned `scroll` to ListPage / DataTable, which append the next page as the user scrolls.
 */
export function useListPage<Q extends ListQuery>(
  load: ListThunk<Q>,
  options: { filters?: Partial<Q>; limit?: number; searchKey?: keyof Q | null; more?: ListThunk<Q>; meta?: PaginationMeta | null } = {},
) {
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadRef = useRef(load);
  const moreRef = useRef(options.more);
  const metaRef = useRef(options.meta);
  const busyRef = useRef(false);
  useEffect(() => {
    loadRef.current = load;
    moreRef.current = options.more;
    metaRef.current = options.meta;
  });
  const searchKey = options.searchKey === undefined ? "search" : options.searchKey;
  const filtersKey = JSON.stringify(options.filters ?? {});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // A filter change starts again from page 1 (adjusting state during render, not in an effect).
  const [lastFilters, setLastFilters] = useState(filtersKey);
  if (lastFilters !== filtersKey) {
    setLastFilters(filtersKey);
    setPage(1);
  }

  const buildQuery = useCallback(
    (forPage: number) =>
      ({
        page: forPage,
        limit: options.limit ?? DEFAULT_LIMIT,
        ...(searchKey && debounced ? { [searchKey]: debounced } : {}),
        ...JSON.parse(filtersKey),
      }) as Q,
    [debounced, filtersKey, options.limit, searchKey],
  );

  const reload = useCallback(() => {
    void dispatch(loadRef.current(buildQuery(page)));
  }, [dispatch, buildQuery, page]);

  useEffect(() => {
    reload();
  }, [reload]);

  const loadMore = useCallback(async () => {
    const meta = metaRef.current;
    if (!moreRef.current || busyRef.current || !meta?.hasNextPage) return;
    busyRef.current = true;
    setIsLoadingMore(true);
    try {
      await dispatch(moreRef.current(buildQuery(meta.page + 1)));
    } finally {
      busyRef.current = false;
      setIsLoadingMore(false);
    }
  }, [dispatch, buildQuery]);

  const hasMore = Boolean(options.more && options.meta?.hasNextPage);
  const total = options.meta?.totalItems ?? null;
  const scroll = useMemo<InfiniteScroll | undefined>(
    () => (options.more ? { onLoadMore: () => void loadMore(), hasMore, isLoadingMore, total } : undefined),
    [options.more, loadMore, hasMore, isLoadingMore, total],
  );

  return { search, setSearch, page, setPage, reload, loadMore, hasMore, isLoadingMore, scroll };
}
