import { faqAPI } from "@/utils/apiService";
import type { ContentQuery, Faq, FaqInput } from "@/types/models";
import { createCrudSlice } from "./utils/createCrudSlice";

/** CMS › Content › FAQs. */
const faq = createCrudSlice<"faq", Faq, Faq, FaqInput, ContentQuery>({
  name: "faq",
  api: faqAPI,
  defaultQuery: { page: 1, limit: 50 },
});

export const {
  fetchList: fetchFaqs,
  fetchMore: fetchMoreFaqs,
  fetchById: fetchFaqById,
  create: createFaq,
  update: updateFaq,
  remove: deleteFaq,
} = faq.thunks;

export const {
  setQuery: setFaqQuery,
  clearError: clearFaqError,
  clearCurrent: clearCurrentFaq,
  clearMessage: clearFaqMessage,
  reset: resetFaqState,
} = faq.actions;

export const {
  selectState: selectFaqState,
  selectItems: selectFaqs,
  selectMeta: selectFaqMeta,
  selectCurrent: selectCurrentFaq,
  selectIsLoading: selectFaqsIsLoading,
  selectIsDetailLoading: selectFaqIsDetailLoading,
  selectIsCreating: selectFaqIsCreating,
  selectIsUpdating: selectFaqIsUpdating,
  selectIsDeleting: selectFaqIsDeleting,
  selectError: selectFaqError,
  selectUpdateError: selectFaqUpdateError,
  selectById: selectFaqById,
} = faq.selectors;

export default faq.reducer;
