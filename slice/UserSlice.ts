import { userAPI } from "@/utils/apiService";
import type { CmsUser, CreateUserInput, RoleSummary, UserQuery } from "@/types/models";
import type { Id } from "@/types/api";
import { createApiThunk, errorMessage } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › User Management › Users: CRUD, one role per user, force logout. */
export const fetchUserRole = createApiThunk("user/fetchRole", (id: Id) => userAPI.getRole(id));
export const setUserRole = createApiThunk("user/setRole", async ({ id, roleId }: { id: Id; roleId: Id }) => {
  await userAPI.setRole(id, roleId);
  return userAPI.getRole(id);
});
export const removeUserRole = createApiThunk("user/removeRole", (id: Id) => userAPI.removeRole(id));
export const forceLogoutUser = createApiThunk("user/forceLogout", (id: Id) => userAPI.forceLogout(id));
export const forceLogoutAllUsers = createApiThunk("user/forceLogoutAll", () => userAPI.forceLogoutAll());

const user = createCrudSlice<
  "user",
  CmsUser,
  CmsUser,
  CreateUserInput,
  UserQuery,
  { currentRole: RoleSummary | null; isRoleUpdating: boolean; isForcingLogout: boolean }
>({
  name: "user",
  // Role changes go through setUserRole/removeUserRole, so PATCH only needs the create fields.
  api: { ...userAPI, update: (id, input) => userAPI.update(id, input) },
  defaultQuery: { page: 1, limit: 20 },
  extraState: { currentRole: null, isRoleUpdating: false, isForcingLogout: false },
  extraReducers: (builder, asCrud) => {
    builder
      .addCase(fetchUserRole.fulfilled, (state, action) => {
        asCrud(state).currentRole = action.payload.data;
      })
      .addCase(setUserRole.pending, (state) => {
        asCrud(state).isRoleUpdating = true;
        asCrud(state).updateError = null;
      })
      .addCase(setUserRole.fulfilled, (state, action) => {
        asCrud(state).isRoleUpdating = false;
        asCrud(state).currentRole = action.payload.data;
      })
      .addCase(setUserRole.rejected, (state, action) => {
        asCrud(state).isRoleUpdating = false;
        asCrud(state).updateError = errorMessage(action.payload);
      })
      .addCase(removeUserRole.fulfilled, (state) => {
        asCrud(state).currentRole = null;
      })
      .addCase(removeUserRole.rejected, (state, action) => {
        asCrud(state).updateError = errorMessage(action.payload);
      })
      .addCase(forceLogoutUser.pending, (state) => {
        asCrud(state).isForcingLogout = true;
      })
      .addCase(forceLogoutUser.fulfilled, (state, action) => {
        asCrud(state).isForcingLogout = false;
        asCrud(state).lastMessage = action.payload.message;
      })
      .addCase(forceLogoutUser.rejected, (state, action) => {
        asCrud(state).isForcingLogout = false;
        asCrud(state).error = errorMessage(action.payload);
      })
      .addCase(forceLogoutAllUsers.fulfilled, (state, action) => {
        asCrud(state).lastMessage = action.payload.message;
      });
  },
});

export const {
  fetchList: fetchUsers,
  fetchMore: fetchMoreUsers,
  fetchById: fetchUserById,
  create: createUser,
  update: updateUser,
  remove: deleteUser,
} = user.thunks;

export const {
  setQuery: setUserQuery,
  clearError: clearUserError,
  clearCurrent: clearCurrentUser,
  clearMessage: clearUserMessage,
  reset: resetUserState,
} = user.actions;

export const {
  selectState: selectUserState,
  selectItems: selectUsers,
  selectMeta: selectUserMeta,
  selectCurrent: selectCurrentUser,
  selectIsLoading: selectUsersIsLoading,
  selectIsDetailLoading: selectUserIsDetailLoading,
  selectIsCreating: selectUserIsCreating,
  selectIsUpdating: selectUserIsUpdating,
  selectIsDeleting: selectUserIsDeleting,
  selectError: selectUserError,
  selectUpdateError: selectUserUpdateError,
  selectById: selectUserById,
} = user.selectors;

export const selectCurrentUserRole = (state: { user: { currentRole: RoleSummary | null } }) => state.user.currentRole;
export const selectUserIsRoleUpdating = (state: { user: { isRoleUpdating: boolean } }) => state.user.isRoleUpdating;

export default user.reducer;
