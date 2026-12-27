import { roleAPI } from "@/utils/apiService";
import type { PermissionFlagsInput, Role, RoleInput, RolePermission, RoleQuery } from "@/types/models";
import type { Id } from "@/types/api";
import { andThen, createApiThunk, errorMessage } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/**
 * CMS › User Management › Roles, plus the permission matrix (SPB GetPermissionForRole / AssignBulkPermission).
 * `permissions` is the flat list of tasks with this role's can_* flags; build the tree from parent_id.
 */
export const fetchRoleLookup = createApiThunk("role/fetchLookup", (query: { is_storefront?: boolean } | void) =>
  roleAPI.lookup(query ?? undefined),
);
export const fetchRolePermissions = createApiThunk("role/fetchPermissions", (id: Id) => roleAPI.getPermissions(id));
export const saveRolePermissions = createApiThunk(
  "role/savePermissions",
  ({ id, permissions }: { id: Id; permissions: PermissionFlagsInput[] }) =>
    andThen(roleAPI.savePermissions(id, permissions), () => roleAPI.getPermissions(id)),
);

type Flag = "can_view" | "can_create" | "can_update" | "can_delete";

const role = createCrudSlice<
  "role",
  Role,
  Role,
  RoleInput,
  RoleQuery,
  { lookup: { id: Id; name: string }[]; permissions: RolePermission[]; isPermissionsLoading: boolean; isSavingPermissions: boolean }
>({
  name: "role",
  api: roleAPI,
  defaultQuery: { page: 1, limit: 20 },
  extraState: { lookup: [], permissions: [], isPermissionsLoading: false, isSavingPermissions: false },
  extraReducers: (builder, asCrud) => {
    builder
      .addCase(fetchRoleLookup.fulfilled, (state, action) => {
        asCrud(state).lookup = action.payload.data;
      })
      .addCase(fetchRolePermissions.pending, (state) => {
        asCrud(state).isPermissionsLoading = true;
        asCrud(state).error = null;
      })
      .addCase(fetchRolePermissions.fulfilled, (state, action) => {
        asCrud(state).isPermissionsLoading = false;
        asCrud(state).permissions = action.payload.data;
      })
      .addCase(fetchRolePermissions.rejected, (state, action) => {
        asCrud(state).isPermissionsLoading = false;
        asCrud(state).error = errorMessage(action.payload);
      })
      .addCase(saveRolePermissions.pending, (state) => {
        asCrud(state).isSavingPermissions = true;
        asCrud(state).updateError = null;
      })
      .addCase(saveRolePermissions.fulfilled, (state, action) => {
        asCrud(state).isSavingPermissions = false;
        asCrud(state).permissions = action.payload.data;
        asCrud(state).lastMessage = action.payload.message;
      })
      .addCase(saveRolePermissions.rejected, (state, action) => {
        asCrud(state).isSavingPermissions = false;
        asCrud(state).updateError = errorMessage(action.payload);
      });
  },
});

export const {
  fetchList: fetchRoles,
  fetchMore: fetchMoreRoles,
  fetchById: fetchRoleById,
  create: createRole,
  update: updateRole,
  remove: deleteRole,
} = role.thunks;

export const {
  setQuery: setRoleQuery,
  clearError: clearRoleError,
  clearCurrent: clearCurrentRole,
  clearMessage: clearRoleMessage,
  reset: resetRoleState,
} = role.actions;

export const {
  selectState: selectRoleState,
  selectItems: selectRoles,
  selectMeta: selectRoleMeta,
  selectCurrent: selectCurrentRole,
  selectIsLoading: selectRolesIsLoading,
  selectIsDetailLoading: selectRoleIsDetailLoading,
  selectIsCreating: selectRoleIsCreating,
  selectIsUpdating: selectRoleIsUpdating,
  selectIsDeleting: selectRoleIsDeleting,
  selectError: selectRoleError,
  selectUpdateError: selectRoleUpdateError,
  selectById: selectRoleById,
} = role.selectors;

type RoleRoot = { role: { lookup: { id: Id; name: string }[]; permissions: RolePermission[]; isPermissionsLoading: boolean; isSavingPermissions: boolean } };
export const selectRoleLookup = (state: RoleRoot) => state.role.lookup;
export const selectRolePermissions = (state: RoleRoot) => state.role.permissions;
export const selectRolePermissionsIsLoading = (state: RoleRoot) => state.role.isPermissionsLoading;
export const selectRoleIsSavingPermissions = (state: RoleRoot) => state.role.isSavingPermissions;

/**
 * Toggles one flag in a local copy of the matrix (for the permission editor before saving).
 * Granting create/update/delete also grants view; removing view removes everything.
 */
export function togglePermission(rows: RolePermission[], taskId: Id, flag: Flag): PermissionFlagsInput[] {
  return rows.map((row) => {
    const next: PermissionFlagsInput = {
      permission_task_id: row.permission_task_id,
      can_view: row.can_view,
      can_create: row.can_create,
      can_update: row.can_update,
      can_delete: row.can_delete,
    };
    if (row.permission_task_id !== taskId) return next;
    next[flag] = !row[flag];
    if (flag !== "can_view" && next[flag]) next.can_view = true;
    if (flag === "can_view" && !next.can_view) {
      next.can_create = false;
      next.can_update = false;
      next.can_delete = false;
    }
    return next;
  });
}

export default role.reducer;
