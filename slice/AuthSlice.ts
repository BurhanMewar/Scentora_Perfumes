import { createAction, createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { storefrontAuthAPI } from "@/utils/apiService";
import type { ApiError } from "@/types/api";
import type { AuthSession, AuthUser, ChangePasswordInput, ForgotPasswordInput, LoginInput, RegisterInput, ResetPasswordInput, RoleSummary } from "@/types/models";
import { fetchCart, mergeGuestCart, resetCart } from "./CartSlice";
import { fetchWishlist, mergeGuestWishlist, resetWishlist } from "./WishlistSlice";
import { createApiThunk, errorMessage } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/**
 * Storefront customer session. Tokens never reach the browser: /api/proxy keeps them in httpOnly
 * cookies, so this slice only holds the profile. Signing in merges the guest bag and wishlist.
 */
export interface AuthState {
  user: AuthUser | null;
  role: RoleSummary | null;
  isAuthenticated: boolean;
  /** True once the first /me check finished (avoid flashing "Sign in" for signed-in users). */
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  /** Forgot / reset / change password (separate from sign-in so the forms don't share errors). */
  isPasswordLoading: boolean;
  passwordError: string | null;
  passwordMessage: string | null;
}

const initialState: AuthState = {
  user: null,
  role: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  error: null,
  isPasswordLoading: false,
  passwordError: null,
  passwordMessage: null,
};

type SessionThunkConfig = { rejectValue: ApiError };

/** Shared by login and register: on success, merge the guest bag/wishlist into the account. */
function sessionThunk<TInput>(type: string, call: (input: TInput) => ReturnType<typeof storefrontAuthAPI.login>) {
  return createAsyncThunk<AuthSession, TInput, SessionThunkConfig>(type, async (input, { dispatch, rejectWithValue }) => {
    try {
      const response = await call(input);
      if (!response.success) {
        return rejectWithValue({ message: response.message, statusCode: response.statusCode, errors: response.errors });
      }
      await Promise.all([dispatch(mergeGuestCart()), dispatch(mergeGuestWishlist())]);
      return response.data;
    } catch {
      return rejectWithValue({ message: "Network error. Please try again.", statusCode: 0, errors: null });
    }
  });
}

export const loginCustomer = sessionThunk<LoginInput>("auth/login", (input) => storefrontAuthAPI.login(input));
export const registerCustomer = sessionThunk<RegisterInput>("auth/register", (input) => storefrontAuthAPI.register(input));

/** Restores the session on page load (the cookie may still be valid). */
export const fetchCurrentCustomer = createApiThunk("auth/me", () => storefrontAuthAPI.me());

/** Emails a one-time code for resetting the password (the API answers the same whether or not the email exists). */
export const requestPasswordReset = createApiThunk("auth/forgotPassword", (input: ForgotPasswordInput) => storefrontAuthAPI.forgotPassword(input));
export const resetPassword = createApiThunk("auth/resetPassword", (input: ResetPasswordInput) => storefrontAuthAPI.resetPassword(input));
export const changePassword = createApiThunk("auth/changePassword", (input: ChangePasswordInput) => storefrontAuthAPI.changePassword(input));

/** Clears the customer from state (logout, or a session that could not be refreshed). */
export const customerSignedOut = createAction("auth/signedOut");

export const logoutCustomer = createAsyncThunk("auth/logout", async (_: void, { dispatch }) => {
  await storefrontAuthAPI.logout().catch(() => undefined);
  // Clear first so the cart/wishlist reload as a guest instead of hitting the (now closed) account.
  dispatch(customerSignedOut());
  dispatch(resetCart());
  dispatch(resetWishlist());
  await Promise.all([dispatch(fetchCart()), dispatch(fetchWishlist())]);
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    clearPasswordState: (state) => {
      state.passwordError = null;
      state.passwordMessage = null;
    },
    setCustomerProfileName: (state, action: PayloadAction<string>) => {
      if (state.user) state.user.name = action.payload;
    },
  },
  extraReducers: (builder) => {
    for (const thunk of [loginCustomer, registerCustomer] as const) {
      builder
        .addCase(thunk.pending, (state) => {
          state.isLoading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.isLoading = false;
          state.isAuthenticated = true;
          state.isInitialized = true;
          state.user = action.payload.user;
          state.role = action.payload.role;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.isLoading = false;
          state.error = errorMessage(action.payload);
        });
    }
    const passwordOptions = {
      flag: "isPasswordLoading",
      errorKey: "passwordError",
      onPending: (s: AuthState) => void (s.passwordMessage = null),
      onFulfilled: (s: AuthState, p: { message: string }) => void (s.passwordMessage = p.message || "Done."),
    } as const;
    trackAsync(builder, requestPasswordReset, passwordOptions);
    trackAsync(builder, resetPassword, passwordOptions);
    trackAsync(builder, changePassword, passwordOptions);
    builder
      .addCase(fetchCurrentCustomer.fulfilled, (state, action) => {
        state.isInitialized = true;
        state.isAuthenticated = true;
        state.user = action.payload.data.user;
        state.role = action.payload.data.role;
      })
      .addCase(fetchCurrentCustomer.rejected, (state) => {
        state.isInitialized = true;
        state.isAuthenticated = false;
        state.user = null;
        state.role = null;
      })
      .addCase(customerSignedOut, (state) => {
        state.user = null;
        state.role = null;
        state.isAuthenticated = false;
      });
  },
});

export const { clearAuthError, clearPasswordState, setCustomerProfileName } = authSlice.actions;

type Root = { auth: AuthState };
export const selectAuth = (state: Root) => state.auth;
export const selectCustomer = (state: Root) => state.auth.user;
export const selectIsCustomerAuthenticated = (state: Root) => state.auth.isAuthenticated;
export const selectAuthIsInitialized = (state: Root) => state.auth.isInitialized;
export const selectAuthIsLoading = (state: Root) => state.auth.isLoading;
export const selectAuthError = (state: Root) => state.auth.error;

export default authSlice.reducer;
