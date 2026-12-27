import { createSlice } from "@reduxjs/toolkit";
import { notificationAPI } from "@/utils/apiService";
import type { Id, ListQuery, PaginationMeta } from "@/types/api";
import type { Notification } from "@/types/models";
import { createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** Storefront in-app notifications (order updates). */
export interface NotificationState {
  items: Notification[];
  meta: PaginationMeta | null;
  unread: number;
  isLoading: boolean;
  isMarking: boolean;
  error: string | null;
}

const initialState: NotificationState = { items: [], meta: null, unread: 0, isLoading: false, isMarking: false, error: null };

export const fetchNotifications = createApiThunk("notification/fetch", (query: ListQuery | void) =>
  notificationAPI.list(query ?? { page: 1, limit: 20 }),
);
export const fetchUnreadCount = createApiThunk("notification/unreadCount", () => notificationAPI.unreadCount());
export const markNotificationRead = createApiThunk("notification/markRead", (id: Id) => notificationAPI.markRead(id));
export const markAllNotificationsRead = createApiThunk("notification/markAllRead", () => notificationAPI.markAllRead());

const notificationSlice = createSlice({
  name: "notification",
  initialState,
  reducers: {
    resetNotifications: () => initialState,
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchNotifications, {
      flag: "isLoading",
      // Page 1 replaces the list; later pages append (infinite scroll).
      onFulfilled: (s, p, arg) => {
        const page = (arg && arg.page) || 1;
        if (page > 1) {
          const seen = new Set(s.items.map((n) => n.id));
          s.items.push(...(p.data as Notification[]).filter((n) => !seen.has(n.id)));
        } else {
          s.items = p.data;
        }
        s.meta = p.meta;
      },
    });
    builder.addCase(fetchUnreadCount.fulfilled, (state, action) => {
      state.unread = action.payload.data.unread;
    });
    trackAsync(builder, markNotificationRead, {
      flag: "isMarking",
      onFulfilled: (s, p, id) => {
        s.unread = p.data.unread;
        s.items = s.items.map((n) => (n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n));
      },
    });
    trackAsync(builder, markAllNotificationsRead, {
      flag: "isMarking",
      onFulfilled: (s, p) => {
        s.unread = p.data.unread;
        s.items = s.items.map((n) => ({ ...n, is_read: true }));
      },
    });
  },
});

export const { resetNotifications } = notificationSlice.actions;

type Root = { notification: NotificationState };
export const selectNotifications = (state: Root) => state.notification.items;
export const selectNotificationsMeta = (state: Root) => state.notification.meta;
export const selectUnreadCount = (state: Root) => state.notification.unread;
export const selectNotificationsIsLoading = (state: Root) => state.notification.isLoading;

export default notificationSlice.reducer;
