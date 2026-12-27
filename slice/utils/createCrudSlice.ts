import { createSlice, type ActionReducerMapBuilder, type AsyncThunk } from "@reduxjs/toolkit";
import type { ApiError, ApiResponse, Id, ListQuery, PaginationMeta } from "@/types/api";
import { type ApiPayload, createApiThunk, errorMessage } from "./createApiThunk";

/** State shape shared by every CMS CRUD slice (same flags as the SPB slices). */
export interface CrudState<TRow, TDetail, TQuery extends ListQuery> {
  items: TRow[];
  meta: PaginationMeta | null;
  query: TQuery;
  current: TDetail | null;
  isLoading: boolean;
  /** True while the next page is being appended (infinite scroll). */
  isLoadingMore: boolean;
  isDetailLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;
  updateError: string | null;
  lastMessage: string | null;
}

export interface CrudApi<TRow, TDetail, TInput, TQuery> {
  list: (query?: TQuery) => Promise<ApiResponse<TRow[]>>;
  getById: (id: Id) => Promise<ApiResponse<TDetail>>;
  create: (input: TInput) => Promise<ApiResponse<TDetail>>;
  update: (id: Id, input: Partial<TInput>) => Promise<ApiResponse<TDetail>>;
  remove: (id: Id) => Promise<ApiResponse<null>>;
}

export const initialCrudState = <TRow, TDetail, TQuery extends ListQuery>(query: TQuery): CrudState<TRow, TDetail, TQuery> => ({
  items: [],
  meta: null,
  query,
  current: null,
  isLoading: false,
  isLoadingMore: false,
  isDetailLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  updateError: null,
  lastMessage: null,
});

/**
 * Builds a standard CMS resource slice: fetchList / fetchById / create / update / remove thunks,
 * clear* reducers and selectors. Pass `extraReducers` to handle the resource's own thunks;
 * mutate `state` through the `asCrud` cast it receives.
 */
export function createCrudSlice<
  N extends string,
  TRow extends { id: Id },
  TDetail extends { id: Id },
  TInput,
  TQuery extends ListQuery = ListQuery,
  E extends object = Record<never, never>,
>(options: {
  name: N;
  /** Extra state fields for the resource's own thunks (lookups, sub-lists…). */
  extraState?: E;
  api: CrudApi<TRow, TDetail, TInput, TQuery>;
  defaultQuery?: TQuery;
  /** Converts a detail response into its list row (default: the detail itself). */
  toRow?: (detail: TDetail) => TRow;
  extraReducers?: (
    builder: ActionReducerMapBuilder<CrudState<TRow, TDetail, TQuery> & E>,
    asCrud: (state: unknown) => CrudState<TRow, TDetail, TQuery> & E,
  ) => void;
}) {
  const { name, api } = options;
  const toRow = options.toRow ?? ((detail: TDetail) => detail as unknown as TRow);
  type State = CrudState<TRow, TDetail, TQuery> & E;
  const asCrud = (state: unknown) => state as State;
  const initial = (): State => ({
    ...initialCrudState<TRow, TDetail, TQuery>(options.defaultQuery ?? ({} as TQuery)),
    ...(options.extraState ?? ({} as E)),
  });

  const fetchList = createApiThunk(`${name}/fetchList`, (query: TQuery | void) => api.list(query ?? undefined));
  /** Appends the next page of the current list (`{ ...query, page: meta.page + 1 }`). */
  const fetchMore = createApiThunk(`${name}/fetchMore`, (query: TQuery) => api.list(query));
  const fetchById = createApiThunk(`${name}/fetchById`, (id: Id) => api.getById(id));
  const create = createApiThunk(`${name}/create`, (input: TInput) => api.create(input));
  const update = createApiThunk(`${name}/update`, ({ id, input }: { id: Id; input: Partial<TInput> }) => api.update(id, input));
  const remove = createApiThunk(`${name}/remove`, async (id: Id) => {
    const response = await api.remove(id);
    return { ...response, data: id } as ApiResponse<Id>;
  });

  const slice = createSlice({
    name,
    initialState: initial(),
    reducers: {
      setQuery: (state, action: { payload: Partial<TQuery> }) => {
        const s = asCrud(state);
        s.query = { ...s.query, ...action.payload };
      },
      clearError: (state) => {
        const s = asCrud(state);
        s.error = null;
        s.updateError = null;
      },
      clearCurrent: (state) => {
        asCrud(state).current = null;
      },
      clearMessage: (state) => {
        asCrud(state).lastMessage = null;
      },
      reset: () => initial(),
    },
    extraReducers: (builder) => {
      addPagedListCases(builder, fetchList, fetchMore, { rowsKey: "items" });
      builder
        .addCase(fetchById.pending, (state) => {
          const s = asCrud(state);
          s.isDetailLoading = true;
          s.error = null;
        })
        .addCase(fetchById.fulfilled, (state, action) => {
          const s = asCrud(state);
          s.isDetailLoading = false;
          s.current = action.payload.data;
        })
        .addCase(fetchById.rejected, (state, action) => {
          const s = asCrud(state);
          s.isDetailLoading = false;
          s.error = errorMessage(action.payload);
        })
        .addCase(create.pending, (state) => {
          const s = asCrud(state);
          s.isCreating = true;
          s.updateError = null;
        })
        .addCase(create.fulfilled, (state, action) => {
          const s = asCrud(state);
          s.isCreating = false;
          s.current = action.payload.data;
          s.items = [toRow(action.payload.data), ...s.items];
          s.lastMessage = action.payload.message;
        })
        .addCase(create.rejected, (state, action) => {
          const s = asCrud(state);
          s.isCreating = false;
          s.updateError = errorMessage(action.payload);
        })
        .addCase(update.pending, (state) => {
          const s = asCrud(state);
          s.isUpdating = true;
          s.updateError = null;
        })
        .addCase(update.fulfilled, (state, action) => {
          const s = asCrud(state);
          s.isUpdating = false;
          s.current = action.payload.data;
          s.items = s.items.map((row) => (row.id === action.payload.data.id ? { ...row, ...toRow(action.payload.data) } : row));
          s.lastMessage = action.payload.message;
        })
        .addCase(update.rejected, (state, action) => {
          const s = asCrud(state);
          s.isUpdating = false;
          s.updateError = errorMessage(action.payload);
        })
        .addCase(remove.pending, (state) => {
          const s = asCrud(state);
          s.isDeleting = true;
          s.error = null;
        })
        .addCase(remove.fulfilled, (state, action) => {
          const s = asCrud(state);
          s.isDeleting = false;
          s.items = s.items.filter((row) => row.id !== action.payload.data);
          if (s.current?.id === action.payload.data) s.current = null;
          if (s.meta) s.meta = { ...s.meta, totalItems: Math.max(s.meta.totalItems - 1, 0) };
          s.lastMessage = action.payload.message;
        })
        .addCase(remove.rejected, (state, action) => {
          const s = asCrud(state);
          s.isDeleting = false;
          s.error = errorMessage(action.payload);
        });
      options.extraReducers?.(builder as unknown as ActionReducerMapBuilder<State>, asCrud);
    },
  });

  type Root = { [K in N]: State };
  const selectors = {
    selectState: (root: Root) => root[name],
    selectItems: (root: Root) => root[name].items,
    selectMeta: (root: Root) => root[name].meta,
    selectQuery: (root: Root) => root[name].query,
    selectCurrent: (root: Root) => root[name].current,
    selectIsLoading: (root: Root) => root[name].isLoading,
    selectIsLoadingMore: (root: Root) => root[name].isLoadingMore,
    selectIsDetailLoading: (root: Root) => root[name].isDetailLoading,
    selectIsCreating: (root: Root) => root[name].isCreating,
    selectIsUpdating: (root: Root) => root[name].isUpdating,
    selectIsDeleting: (root: Root) => root[name].isDeleting,
    selectError: (root: Root) => root[name].error,
    selectUpdateError: (root: Root) => root[name].updateError,
    selectById: (root: Root, id: Id) => root[name].items.find((row) => row.id === id),
  };

  return { slice, reducer: slice.reducer, actions: slice.actions, thunks: { fetchList, fetchMore, fetchById, create, update, remove }, selectors };
}

// ------------------------------------------------------------------ paged lists (infinite scroll)

/** State fields a paged (infinite-scroll) list needs. `rowsKey` names the array holding the rows. */
export interface PagedListFields<Q> {
  meta: PaginationMeta | null;
  query: Q;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
}

/** Identity of a list query without its page: two queries with the same key show the same list. */
export function listKey(query: unknown) {
  if (!query || typeof query !== "object") return "";
  const entries = Object.entries(query as Record<string, unknown>)
    .filter(([k, v]) => k !== "page" && v !== undefined && v !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}

const pageOf = (query: unknown) => Number((query as { page?: number } | undefined)?.page ?? 1);

/** Appends `incoming` rows not already present (by key). */
export function appendRows<T>(existing: T[], incoming: T[], key: (row: T) => string) {
  const seen = new Set(existing.map(key));
  return [...existing, ...incoming.filter((row) => !seen.has(key(row)))];
}

/**
 * Wires a list thunk (replaces the rows: page 1 or a filter change) and a "more" thunk (appends the next page)
 * on one slice. Stale responses are ignored: a list response whose query is no longer current, or a page that
 * arrives after the filters changed / while a fresh list is loading.
 */
export function addPagedListCases<S, Row, Q>(
  builder: ActionReducerMapBuilder<S>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- list thunks take Q, Q | void, …
  list: AsyncThunk<ApiPayload<Row[]>, any, { rejectValue: ApiError }>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  more: AsyncThunk<ApiPayload<Row[]>, any, { rejectValue: ApiError }>,
  options: { rowsKey: keyof S; rowKey?: (row: Row) => string },
) {
  const rowKey = options.rowKey ?? ((row: Row) => String((row as { id?: unknown }).id));
  type Mutable = PagedListFields<Q> & Record<string, unknown>;
  const asList = (state: unknown) => state as Mutable;
  const rows = options.rowsKey as string;

  builder
    .addCase(list.pending, (state, action) => {
      const s = asList(state);
      s.isLoading = true;
      s.error = null;
      if (action.meta.arg) s.query = action.meta.arg as Q;
    })
    .addCase(list.fulfilled, (state, action) => {
      const s = asList(state);
      const arg = action.meta.arg;
      if (arg && (listKey(arg) !== listKey(s.query) || pageOf(arg) !== pageOf(s.query))) return;
      s.isLoading = false;
      s[rows] = action.payload.data;
      s.meta = action.payload.meta;
    })
    .addCase(list.rejected, (state, action) => {
      const s = asList(state);
      const arg = action.meta.arg;
      if (arg && (listKey(arg) !== listKey(s.query) || pageOf(arg) !== pageOf(s.query))) return;
      s.isLoading = false;
      s.error = errorMessage(action.payload);
    })
    .addCase(more.pending, (state) => {
      asList(state).isLoadingMore = true;
    })
    .addCase(more.fulfilled, (state, action) => {
      const s = asList(state);
      s.isLoadingMore = false;
      const arg = action.meta.arg;
      const expectedPage = (s.meta?.page ?? 0) + 1;
      if (s.isLoading || listKey(arg) !== listKey(s.query) || pageOf(arg) !== expectedPage) return;
      s[rows] = appendRows(s[rows] as Row[], action.payload.data, rowKey);
      s.meta = action.payload.meta;
    })
    .addCase(more.rejected, (state, action) => {
      const s = asList(state);
      s.isLoadingMore = false;
      if (listKey(action.meta.arg) === listKey(s.query)) s.error = errorMessage(action.payload);
    });
}
