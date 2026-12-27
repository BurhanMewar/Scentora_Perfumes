import { createAction, createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { cmsAuthAPI } from "@/utils/apiService";
import type { AuthSession, AuthUser, ChangePasswordInput, LoginInput, PermissionNode, RoleSummary, StaffProfileInput } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/**
 * CMS staff session (separate cookies from the storefront session).
 * `permissions` is the menu tree with can_* flags: build the sidebar from it and use
 * selectCan() to show/hide buttons. The API enforces the same rules server-side.
 */
export interface CmsAuthState {
  user: AuthUser | null;
  role: RoleSummary | null;
  permissions: PermissionNode[];
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  isChangingPassword: boolean;
  passwordError: string | null;
  passwordMessage: string | null;
  isSavingProfile: boolean;
  profileError: string | null;
}

const initialState: CmsAuthState = {
  user: null,
  role: null,
  permissions: [],
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  error: null,
  isChangingPassword: false,
  passwordError: null,
  passwordMessage: null,
  isSavingProfile: false,
  profileError: null,
};

export type PermissionAction = "view" | "create" | "update" | "delete";

export const loginStaff = createApiThunk("cmsAuth/login", (input: LoginInput) => cmsAuthAPI.login(input));
export const fetchCurrentStaff = createApiThunk("cmsAuth/me", () => cmsAuthAPI.me());
/** POST /cms/auth/change-password. A wrong current password is a 400 (the session stays signed in). */
export const changeStaffPassword = createApiThunk("cmsAuth/changePassword", (input: ChangePasswordInput) => cmsAuthAPI.changePassword(input));
/** PATCH /cms/auth/me — the signed-in staff member's own profile (email and role stay read-only). */
export const updateStaffProfile = createApiThunk("cmsAuth/updateProfile", (input: StaffProfileInput) => cmsAuthAPI.updateMe(input));
export const staffSignedOut = createAction("cmsAuth/signedOut");
export const logoutStaff = createAsyncThunk("cmsAuth/logout", async (_: void, { dispatch }) => {
  await cmsAuthAPI.logout().catch(() => undefined);
  dispatch(staffSignedOut());
});

const cmsAuthSlice = createSlice({
  name: "cmsAuth",
  initialState,
  reducers: {
    clearCmsAuthError: (state) => {
      state.error = null;
    },
    clearPasswordStatus: (state) => {
      state.passwordError = null;
      state.passwordMessage = null;
    },
  },
  extraReducers: (builder) => {
    trackAsync(builder, loginStaff, {
      flag: "isLoading",
      onFulfilled: (s, p) => {
        s.user = p.data.user;
        s.role = p.data.role;
        s.permissions = p.data.permissions;
        s.isAuthenticated = true;
        s.isInitialized = true;
      },
    });
    trackAsync(builder, changeStaffPassword, {
      flag: "isChangingPassword",
      errorKey: "passwordError",
      onPending: (s) => void (s.passwordMessage = null),
      onFulfilled: (s, p) => void (s.passwordMessage = p.message || "Password changed."),
    });
    trackAsync(builder, updateStaffProfile, {
      flag: "isSavingProfile",
      errorKey: "profileError",
      onFulfilled: (s, p) => {
        // PATCH /cms/auth/me answers with the whole session { user, role, permissions }.
        const data = p.data as AuthSession | AuthUser;
        if ("user" in data) {
          s.user = data.user;
          s.role = data.role;
          if (data.permissions) s.permissions = data.permissions;
        } else if (s.user) s.user = { ...s.user, ...data };
      },
    });
    builder
      .addCase(fetchCurrentStaff.fulfilled, (state, action) => {
        state.user = action.payload.data.user;
        state.role = action.payload.data.role;
        state.permissions = action.payload.data.permissions;
        state.isAuthenticated = true;
        state.isInitialized = true;
      })
      .addCase(fetchCurrentStaff.rejected, (state) => {
        Object.assign(state, { ...initialState, isInitialized: true });
      })
      .addCase(staffSignedOut, () => ({ ...initialState, isInitialized: true }));
  },
});

export const { clearCmsAuthError, clearPasswordStatus } = cmsAuthSlice.actions;

/** Depth-first search of the permission tree by task code (e.g. "PRODUCTS"). */
export function findPermission(nodes: PermissionNode[], code: string): PermissionNode | null {
  for (const node of nodes) {
    if (node.code?.toUpperCase() === code.toUpperCase()) return node;
    const child = findPermission(node.children, code);
    if (child) return child;
  }
  return null;
}

/** Sidebar items: menu tasks the staff member can view (children filtered the same way). */
export function visibleMenu(nodes: PermissionNode[]): PermissionNode[] {
  return nodes
    .filter((n) => n.is_menu && n.can_view)
    .sort((a, b) => a.display_order - b.display_order)
    .map((n) => ({ ...n, children: visibleMenu(n.children) }));
}

type Root = { cmsAuth: CmsAuthState };
export const selectCmsAuth = (state: Root) => state.cmsAuth;
export const selectStaff = (state: Root) => state.cmsAuth.user;
export const selectStaffRole = (state: Root) => state.cmsAuth.role;
export const selectStaffPermissions = (state: Root) => state.cmsAuth.permissions;
export const selectIsStaffAuthenticated = (state: Root) => state.cmsAuth.isAuthenticated;
export const selectCmsAuthIsInitialized = (state: Root) => state.cmsAuth.isInitialized;
export const selectCmsAuthIsLoading = (state: Root) => state.cmsAuth.isLoading;
export const selectCmsAuthError = (state: Root) => state.cmsAuth.error;
export const selectStaffIsSavingProfile = (state: Root) => state.cmsAuth.isSavingProfile;
export const selectStaffProfileError = (state: Root) => state.cmsAuth.profileError;
export const selectStaffIsChangingPassword = (state: Root) => state.cmsAuth.isChangingPassword;
export const selectStaffPasswordError = (state: Root) => state.cmsAuth.passwordError;
export const selectStaffPasswordMessage = (state: Root) => state.cmsAuth.passwordMessage;
/** `useAppSelector((s) => selectCan(s, "PRODUCTS", "create"))`. */
export const selectCan = (state: Root, code: string, action: PermissionAction) =>
  Boolean(findPermission(state.cmsAuth.permissions, code)?.[`can_${action}`]);

export default cmsAuthSlice.reducer;
