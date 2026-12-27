import type { ActionReducerMapBuilder, AsyncThunk, Draft } from "@reduxjs/toolkit";
import type { ApiError } from "@/types/api";
import { type ApiPayload, errorMessage } from "./createApiThunk";

type BooleanKeys<S> = { [K in keyof S]: S[K] extends boolean ? K : never }[keyof S];
type ErrorKeys<S> = { [K in keyof S]: S[K] extends string | null ? K : never }[keyof S];

/**
 * Wires the usual pending / fulfilled / rejected handling for one API thunk:
 * sets `flag` while running, writes the error message into `errorKey` on failure,
 * and calls `onFulfilled` with the payload on success.
 */
export function trackAsync<S, TData, TArg>(
  builder: ActionReducerMapBuilder<S>,
  thunk: AsyncThunk<ApiPayload<TData>, TArg, { rejectValue: ApiError }>,
  options: {
    flag: BooleanKeys<S>;
    errorKey?: ErrorKeys<S>;
    /** Extra work when the call starts (e.g. remember the filters or the row being changed). */
    onPending?: (state: Draft<S>, arg: TArg) => void;
    onFulfilled?: (state: Draft<S>, payload: ApiPayload<TData>, arg: TArg) => void;
    onRejected?: (state: Draft<S>, arg: TArg) => void;
  },
) {
  // Each action type may only have one case reducer (Redux Toolkit error #29),
  // so every handler for this thunk lives here rather than in extra addCase calls.
  const errorKey = (options.errorKey ?? "error") as keyof Draft<S>;
  const flag = options.flag as unknown as keyof Draft<S>;
  builder
    .addCase(thunk.pending, (state, action) => {
      (state as Record<keyof Draft<S>, unknown>)[flag] = true;
      (state as Record<keyof Draft<S>, unknown>)[errorKey] = null;
      options.onPending?.(state, action.meta.arg);
    })
    .addCase(thunk.fulfilled, (state, action) => {
      (state as Record<keyof Draft<S>, unknown>)[flag] = false;
      options.onFulfilled?.(state, action.payload, action.meta.arg);
    })
    .addCase(thunk.rejected, (state, action) => {
      (state as Record<keyof Draft<S>, unknown>)[flag] = false;
      (state as Record<keyof Draft<S>, unknown>)[errorKey] = errorMessage(action.payload);
      options.onRejected?.(state, action.meta.arg);
    });
}
