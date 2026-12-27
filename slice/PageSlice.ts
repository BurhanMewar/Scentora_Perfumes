import { pageAPI } from "@/utils/apiService";
import type { ContentQuery, Page, PageInput } from "@/types/models";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Content › Pages (About, Privacy, Terms…; published pages are public by slug). */
const page = createCrudSlice<"page", Page, Page, PageInput, ContentQuery>({
  name: "page",
  api: pageAPI,
  defaultQuery: { page: 1, limit: 20 },
});

export const {
  fetchList: fetchPages,
  fetchMore: fetchMorePages,
  fetchById: fetchPageById,
  create: createPage,
  update: updatePage,
  remove: deletePage,
} = page.thunks;

export const {
  setQuery: setPageQuery,
  clearError: clearPageError,
  clearCurrent: clearCurrentPage,
  clearMessage: clearPageMessage,
  reset: resetPageState,
} = page.actions;

export const {
  selectState: selectPageState,
  selectItems: selectPages,
  selectMeta: selectPageMeta,
  selectCurrent: selectCurrentPage,
  selectIsLoading: selectPagesIsLoading,
  selectIsDetailLoading: selectPageIsDetailLoading,
  selectIsCreating: selectPageIsCreating,
  selectIsUpdating: selectPageIsUpdating,
  selectIsDeleting: selectPageIsDeleting,
  selectError: selectPageError,
  selectUpdateError: selectPageUpdateError,
  selectById: selectPageById,
} = page.selectors;

export default page.reducer;
