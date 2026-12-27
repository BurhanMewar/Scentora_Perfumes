import { createAsyncThunk } from "@reduxjs/toolkit";
import type { ApiError, ApiResponse, PaginationMeta } from "@/types/api";

/** What a fulfilled API thunk carries: the envelope's data, pagination meta and message. */
export interface ApiPayload<T> {
  data: T;
  meta: PaginationMeta | null;
  message: string;
}

const NETWORK_ERROR: ApiError = { message: "Network error. Please check your connection and try again.", statusCode: 0, errors: null };

/**
 * createAsyncThunk wired to the API envelope: resolves with { data, meta, message } when `success`,
 * otherwise rejects with { message, statusCode, errors } (read it via action.payload).
 */
export function createApiThunk<TData, TArg = void>(
  type: string,
  call: (arg: TArg, api: { getState: () => unknown; dispatch: (action: unknown) => unknown }) => Promise<ApiResponse<TData>>,
  options?: {
    /** Return false to skip the call (no pending/fulfilled actions), e.g. a page that is already loading. */
    condition?: (arg: TArg, api: { getState: () => unknown }) => boolean;
  },
) {
  return createAsyncThunk<ApiPayload<TData>, TArg, { rejectValue: ApiError }>(
    type,
    async (arg, { rejectWithValue, getState, dispatch }) => {
      try {
        const response = await call(arg, { getState, dispatch: dispatch as (action: unknown) => unknown });
        if (!response.success) {
          return rejectWithValue({ message: response.message, statusCode: response.statusCode, errors: response.errors });
        }
        return { data: response.data, meta: response.meta, message: response.message };
      } catch {
        return rejectWithValue(NETWORK_ERROR);
      }
    },
    options?.condition ? { condition: (arg, { getState }) => options.condition!(arg, { getState }) } : undefined,
  );
}

/**
 * Runs `next` only if `first` succeeded (e.g. save, then re-fetch the list);
 * a failure is passed through so the thunk rejects with the first call's message.
 */
export async function andThen<A, B>(first: Promise<ApiResponse<A>>, next: () => Promise<ApiResponse<B>>): Promise<ApiResponse<B>> {
  const response = await first;
  return response.success ? next() : ({ ...response, data: null } as ApiResponse<B>);
}

/** Builds a successful envelope locally (guest flows that don't call the API). */
export function localResponse<T>(data: T, message = ""): ApiResponse<T> {
  return { success: true, statusCode: 200, message, data, meta: null, errors: null, path: "", timestamp: new Date().toISOString() };
}

/** True when the storefront customer session is active (read without importing AuthSlice). */
export function isCustomerSignedIn(getState: () => unknown) {
  return Boolean((getState() as { auth?: { isAuthenticated?: boolean } }).auth?.isAuthenticated);
}

/** Message for a rejected thunk action (validation details appended). */
export function errorMessage(payload: ApiError | undefined, fallback = "Something went wrong") {
  if (!payload) return fallback;
  return payload.errors?.length ? `${payload.message}: ${payload.errors.join(", ")}` : payload.message;
}
