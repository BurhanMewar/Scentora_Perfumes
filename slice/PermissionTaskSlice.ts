import { permissionTaskAPI } from "@/utils/apiService";
import type { PermissionTask, PermissionTaskInput } from "@/types/models";
import type { ListQuery } from "@/types/api";
import { createApiThunk } from "./utils/createApiThunk";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › User Management › Permission Tasks (the menu/screen tree that permissions attach to). */
export const fetchPermissionTaskParents = createApiThunk("permissionTask/fetchParents", () => permissionTaskAPI.parents());

const permissionTask = createCrudSlice<
  "permissionTask",
  PermissionTask,
  PermissionTask,
  PermissionTaskInput,
  ListQuery,
  { parents: PermissionTask[] }
>({
  name: "permissionTask",
  api: permissionTaskAPI,
  defaultQuery: { page: 1, limit: 50 },
  extraState: { parents: [] },
  extraReducers: (builder, asCrud) => {
    builder.addCase(fetchPermissionTaskParents.fulfilled, (state, action) => {
      asCrud(state).parents = action.payload.data;
    });
  },
});

export const {
  fetchList: fetchPermissionTasks,
  fetchMore: fetchMorePermissionTasks,
  fetchById: fetchPermissionTaskById,
  create: createPermissionTask,
  update: updatePermissionTask,
  remove: deletePermissionTask,
} = permissionTask.thunks;

export const {
  setQuery: setPermissionTaskQuery,
  clearError: clearPermissionTaskError,
  clearCurrent: clearCurrentPermissionTask,
  clearMessage: clearPermissionTaskMessage,
  reset: resetPermissionTaskState,
} = permissionTask.actions;

export const {
  selectState: selectPermissionTaskState,
  selectItems: selectPermissionTasks,
  selectMeta: selectPermissionTaskMeta,
  selectCurrent: selectCurrentPermissionTask,
  selectIsLoading: selectPermissionTasksIsLoading,
  selectIsDetailLoading: selectPermissionTaskIsDetailLoading,
  selectIsCreating: selectPermissionTaskIsCreating,
  selectIsUpdating: selectPermissionTaskIsUpdating,
  selectIsDeleting: selectPermissionTaskIsDeleting,
  selectError: selectPermissionTaskError,
  selectUpdateError: selectPermissionTaskUpdateError,
  selectById: selectPermissionTaskById,
} = permissionTask.selectors;

export const selectPermissionTaskParents = (state: { permissionTask: { parents: PermissionTask[] } }) => state.permissionTask.parents;

export default permissionTask.reducer;
