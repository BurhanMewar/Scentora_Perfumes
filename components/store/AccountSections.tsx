"use client";

import { DEFAULT_COUNTRY } from "@/components/store/format";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import type { Id } from "@/types/api";
import type { Address, AddressInput } from "@/types/models";
import {
  clearAccountError,
  createAddress,
  deleteAddress,
  fetchAddresses,
  fetchProfile,
  selectAccount,
  updateAddress,
  updateProfile,
} from "@/slice/AccountSlice";
import { changePassword, clearPasswordState, selectAuth, setCustomerProfileName } from "@/slice/AuthSlice";
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  selectNotificationsMeta,
  selectNotifications,
  selectNotificationsIsLoading,
  selectUnreadCount,
} from "@/slice/NotificationSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { errorMessage } from "@/slice/utils/createApiThunk";
import ScentLoader from "@/components/ui/ScentLoader";
import { useT } from "@/i18n/I18nProvider";
import InfiniteLoader from "./InfiniteLoader";
import { useDate, useNumber } from "./useMoney";
import { EmptyState } from "./ui";

export const inputClass = "sf-input";
export const labelClass = "sf-label";
const primaryButton = "sf-btn sf-btn-primary";
const ghostButton = "sf-btn sf-btn-secondary";
const linkButton = "inline-flex min-h-11 items-center rounded-full px-3 text-[11px] uppercase tracking-[0.18em] text-[#7A5A28] transition hover:bg-[#F6EEDD] disabled:opacity-40";

function Note({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return tone === "error" ? (
    <p className="mt-5 rounded-xl border border-[#F2C9C4] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A3271B]" role="alert">
      {children}
    </p>
  ) : (
    <p className="mt-5 rounded-xl border border-[#CDE9D6] bg-[#F1FAF4] px-4 py-3 text-[13px] text-[#1F6B3A]" role="status">
      {children}
    </p>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE5D2] pb-4">
      <h2 className="sf-dot font-display text-[24px] font-normal sm:text-[26px]">{title}</h2>
      {action}
    </div>
  );
}

// ------------------------------------------------------------------ profile & password

export function ProfileForm() {
  const dispatch = useAppDispatch();
  const { profile, isSavingProfile } = useAppSelector(selectAccount);
  const { user } = useAppSelector(selectAuth);
  const [name, setName] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const t = useT("storefront");

  useEffect(() => {
    void dispatch(fetchProfile());
  }, [dispatch]);

  const current = name ?? profile?.name ?? user?.name ?? "";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setNote(null);
    const result = await dispatch(updateProfile({ name: current.trim() }));
    if (updateProfile.fulfilled.match(result)) {
      dispatch(setCustomerProfileName(result.payload.data.name ?? current.trim()));
      setName(null);
      setNote({ tone: "success", text: t("account.name_updated", "Your name has been updated.") });
    } else {
      setNote({ tone: "error", text: errorMessage(result.payload, t("account.name_update_failed", "We couldn't update your name.")) });
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[22px] border border-[#EFE5D2] bg-white/65 p-5">
      <h3 className="eyebrow">{t("account.profile", "Profile")}</h3>
      <label className={`${labelClass} mt-5`}>
        {t("account.full_name", "Full name")}
        <input value={current} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={150} className={inputClass} />
      </label>
      <p className="sf-label mt-5">{t("account.email", "Email")}</p>
      <p className="mt-2 break-all text-[15px]" dir="ltr">{profile?.email ?? user?.email}</p>
      {note ? <Note tone={note.tone}>{note.text}</Note> : null}
      <button type="submit" disabled={isSavingProfile || !current.trim() || current.trim() === (profile?.name ?? "")} className={`${primaryButton} mt-7`}>
        {isSavingProfile ? t("common.saving", "Saving…") : t("account.save_name", "Save name")}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const dispatch = useAppDispatch();
  const { isPasswordLoading, passwordError, passwordMessage } = useAppSelector(selectAuth);
  const [currentPassword, setCurrentPassword] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const t = useT("storefront");

  useEffect(() => {
    dispatch(clearPasswordState());
  }, [dispatch]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError(null);
    setDone(false);
    if (next.length < 8) return setLocalError(t("account.password_too_short", "Your new password must be at least 8 characters."));
    if (next !== confirm) return setLocalError(t("account.password_mismatch", "The two new passwords don't match."));
    const result = await dispatch(changePassword({ current_password: currentPassword, new_password: next }));
    if (changePassword.fulfilled.match(result)) {
      setCurrentPassword("");
      setNext("");
      setConfirm("");
      setDone(true);
    }
  }

  const error = localError ?? (done ? null : passwordError);

  return (
    <form onSubmit={submit} className="rounded-[22px] border border-[#EFE5D2] bg-white/65 p-5">
      <h3 className="eyebrow">{t("account.change_password", "Change password")}</h3>
      <label className={`${labelClass} mt-5`}>
        {t("account.current_password", "Current password")}
        <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" className={inputClass} />
      </label>
      <label className={`${labelClass} mt-5`}>
        {t("account.new_password", "New password (at least 8 characters)")}
        <input type="password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={inputClass} />
      </label>
      <label className={`${labelClass} mt-5`}>
        {t("account.confirm_password", "Confirm new password")}
        <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" className={inputClass} />
      </label>
      {error ? <Note tone="error">{error}</Note> : null}
      {done ? <Note tone="success">{passwordMessage || t("account.password_changed", "Your password has been changed.")}</Note> : null}
      <button type="submit" disabled={isPasswordLoading || !currentPassword || !next} className={`${primaryButton} mt-7`}>
        {isPasswordLoading ? t("common.updating", "Updating…") : t("account.update_password", "Update password")}
      </button>
    </form>
  );
}

// ------------------------------------------------------------------ address book

const emptyAddress: Required<AddressInput> = {
  full_name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "",
  is_default: false,
};

function toForm(a: Address): Required<AddressInput> {
  return {
    full_name: a.full_name,
    phone: a.phone,
    address_line1: a.address_line1,
    address_line2: a.address_line2 ?? "",
    city: a.city,
    state: a.state ?? "",
    postal_code: a.postal_code ?? "",
    country: a.country || "Kuwait",
    is_default: a.is_default,
  };
}

/** Drops empty optional fields so the API keeps them null. */
function toInput(form: Required<AddressInput>): AddressInput {
  const input: AddressInput = {
    full_name: form.full_name.trim(),
    phone: form.phone.trim(),
    address_line1: form.address_line1.trim(),
    city: form.city.trim(),
    country: form.country.trim() || "Kuwait",
    is_default: form.is_default,
  };
  if (form.address_line2.trim()) input.address_line2 = form.address_line2.trim();
  if (form.state.trim()) input.state = form.state.trim();
  if (form.postal_code.trim()) input.postal_code = form.postal_code.trim();
  return input;
}

export function AddressBook() {
  const dispatch = useAppDispatch();
  const { addresses, isAddressesLoading, isSavingAddress, isDeletingAddress, updateError } = useAppSelector(selectAccount);
  const [editing, setEditing] = useState<Id | "new" | null>(null);
  const [form, setForm] = useState(emptyAddress);
  const [confirmDelete, setConfirmDelete] = useState<Id | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const t = useT("storefront");

  useEffect(() => {
    void dispatch(fetchAddresses());
  }, [dispatch]);

  function open(target: Address | "new") {
    dispatch(clearAccountError());
    setMessage(null);
    setConfirmDelete(null);
    if (target === "new") {
      setForm({ ...emptyAddress, country: DEFAULT_COUNTRY, is_default: addresses.length === 0 });
      setEditing("new");
    } else {
      setForm(toForm(target));
      setEditing(target.id);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const input = toInput(form);
    const result = editing === "new" ? await dispatch(createAddress(input)) : await dispatch(updateAddress({ id: editing as Id, input }));
    if (result.meta.requestStatus === "fulfilled") {
      setEditing(null);
      setMessage(editing === "new" ? t("account.address_added", "Address added.") : t("account.address_updated", "Address updated."));
    }
  }

  async function makeDefault(a: Address) {
    setMessage(null);
    const result = await dispatch(updateAddress({ id: a.id, input: { is_default: true } }));
    if (updateAddress.fulfilled.match(result)) setMessage(t("account.default_address_updated", "Default address updated."));
  }

  async function remove(id: Id) {
    setMessage(null);
    const result = await dispatch(deleteAddress(id));
    setConfirmDelete(null);
    if (deleteAddress.fulfilled.match(result)) setMessage(t("account.address_removed", "Address removed."));
    else setMessage(errorMessage(result.payload, t("account.address_remove_failed", "We couldn't remove that address.")));
  }

  const set = (key: keyof AddressInput) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <section aria-labelledby="addresses-title">
      <SectionTitle
        title={t("account.address_book", "Address book")}
        action={
          editing === null ? (
            <button type="button" onClick={() => open("new")} className={linkButton}>
              + {t("account.add_address", "Add address")}
            </button>
          ) : null
        }
      />
      <span id="addresses-title" className="sr-only">
        {t("account.address_book", "Address book")}
      </span>

      {message && editing === null ? <Note tone="success">{message}</Note> : null}

      {editing !== null ? (
        <form onSubmit={save} className="mt-5 rounded-[22px] border border-[#EFE5D2] bg-white/65 p-5 sm:p-6" aria-label={editing === "new" ? t("account.new_address", "New address") : t("account.edit_address", "Edit address")}>
          <h3 className="eyebrow">{editing === "new" ? t("account.new_address", "New address") : t("account.edit_address", "Edit address")}</h3>
          <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <AddressField label={t("account.full_name", "Full name")} value={form.full_name} onChange={set("full_name")} autoComplete="name" required />
            <AddressField label={t("account.phone", "Phone")} type="tel" dir="ltr" value={form.phone} onChange={set("phone")} autoComplete="tel" required />
            <AddressField label={t("checkout.address", "Address")} value={form.address_line1} onChange={set("address_line1")} autoComplete="address-line1" required wide />
            <AddressField label={t("checkout.address_line2", "Apartment, floor (optional)")} value={form.address_line2} onChange={set("address_line2")} autoComplete="address-line2" wide />
            <AddressField label={t("checkout.city", "City / area")} value={form.city} onChange={set("city")} autoComplete="address-level2" required />
            <AddressField label={t("checkout.governorate", "Governorate (optional)")} value={form.state} onChange={set("state")} autoComplete="address-level1" />
            <AddressField label={t("checkout.postal_code", "Postal code (optional)")} value={form.postal_code} onChange={set("postal_code")} autoComplete="postal-code" />
            <AddressField label={t("checkout.country", "Country")} value={form.country} onChange={set("country")} autoComplete="country-name" required />
          </div>
          <label className="mt-6 flex min-h-10 cursor-pointer items-center gap-3 text-[13px]">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm((prev) => ({ ...prev, is_default: e.target.checked }))}
              className="h-5 w-5 accent-[#8A6A35]"
            />
            {t("account.use_as_default", "Use as my default address")}
          </label>
          {updateError ? <Note tone="error">{updateError}</Note> : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={isSavingAddress} className={primaryButton}>
              {isSavingAddress ? t("common.saving", "Saving…") : t("account.save_address", "Save address")}
            </button>
            <button type="button" onClick={() => setEditing(null)} className={ghostButton}>
              {t("common.cancel", "Cancel")}
            </button>
          </div>
        </form>
      ) : null}

      {isAddressesLoading && !addresses.length ? (
        <ScentLoader label={t("account.loading_addresses", "Loading addresses")} />
      ) : addresses.length ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className={`flex flex-col rounded-[22px] border bg-white/70 p-5 text-[13px] ${a.is_default ? "border-[#D9C08A] shadow-[0_0_0_3px_rgba(176,141,87,0.12)]" : "border-[#EFE5D2]"}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[14px] text-ink">{a.full_name}</p>
                {a.is_default ? <span className="rounded-full bg-[#F6EEDD] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#7A5A28]">{t("account.default", "Default")}</span> : null}
              </div>
              <p className="mt-2 leading-6 text-[#5E5A52]">
                {[a.address_line1, a.address_line2].filter(Boolean).join(", ")}
                <br />
                {[a.city, a.state, a.postal_code].filter(Boolean).join(", ")}
                <br />
                {a.country}
              </p>
              <p className="mt-1 text-[#5E5A52]">
                <span dir="ltr">{a.phone}</span>
              </p>
              <div className="-ms-3 mt-auto flex flex-wrap gap-x-1 pt-3">
                <button type="button" onClick={() => open(a)} className={linkButton}>
                  {t("common.edit", "Edit")}
                </button>
                {!a.is_default ? (
                  <button type="button" onClick={() => void makeDefault(a)} disabled={isSavingAddress} className={linkButton}>
                    {t("account.set_default", "Set as default")}
                  </button>
                ) : null}
                {confirmDelete === a.id ? (
                  <span className="flex items-center gap-4">
                    <button type="button" onClick={() => void remove(a.id)} disabled={isDeletingAddress} className={`${linkButton} text-[#A3271B]`}>
                      {isDeletingAddress ? t("account.removing", "Removing…") : t("account.confirm_remove", "Confirm remove")}
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(null)} className={linkButton}>
                      {t("account.keep", "Keep")}
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(a.id)} className={linkButton} aria-label={t("account.remove_address_for", "Remove address for {name}", { name: a.full_name })}>
                    {t("common.remove", "Remove")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : editing === null ? (
        <EmptyState
          title={t("account.no_addresses_title", "No saved addresses")}
          body={t("account.no_addresses_body", "Add one to speed up checkout.")}
          action={
            <button type="button" onClick={() => open("new")} className={primaryButton}>
              {t("account.add_address", "Add address")}
            </button>
          }
        />
      ) : null}
    </section>
  );
}

function AddressField({
  label,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
  wide,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  wide?: boolean;
  dir?: "ltr" | "rtl";
}) {
  return (
    <label className={`${labelClass} ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input type={type} value={value} required={required} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} dir={dir} className={inputClass} />
    </label>
  );
}

// ------------------------------------------------------------------ notifications

const NOTIFICATIONS_PAGE = 10;

export function NotificationsPanel() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectNotifications);
  const meta = useAppSelector(selectNotificationsMeta);
  const unread = useAppSelector(selectUnreadCount);
  const isLoading = useAppSelector(selectNotificationsIsLoading);
  const [error, setError] = useState(false);
  const t = useT("storefront");
  const num = useNumber();
  const date = useDate();

  useEffect(() => {
    void dispatch(fetchNotifications({ page: 1, limit: NOTIFICATIONS_PAGE }));
    void dispatch(fetchUnreadCount());
  }, [dispatch]);

  function loadMore() {
    if (isLoading || !meta?.hasNextPage) return;
    setError(false);
    void dispatch(fetchNotifications({ page: meta.page + 1, limit: NOTIFICATIONS_PAGE })).then((r) => setError(r.meta.requestStatus === "rejected"));
  }

  return (
    <section aria-labelledby="notifications-title">
      <SectionTitle
        title={t("account.tab_notifications", "Notifications")}
        action={
          unread > 0 ? (
            <button type="button" onClick={() => void dispatch(markAllNotificationsRead())} className={linkButton}>
              {t("account.mark_all_read", "Mark all as read ({count})", { count: num(unread) })}
            </button>
          ) : null
        }
      />
      <span id="notifications-title" className="sr-only">
        {t("account.tab_notifications", "Notifications")}
      </span>
      {isLoading && !items.length ? (
        <ScentLoader label={t("account.loading_notifications", "Loading notifications")} />
      ) : items.length ? (
        <ul className="mt-5 space-y-2">
          {items.map((n) => (
            <li key={n.id} className={`flex items-start gap-3 rounded-2xl border p-4 ${n.is_read ? "border-[#EFE5D2] bg-white/50" : "border-[#E9D9B6] bg-[#FBF5EA]"}`}>
              <span aria-hidden className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${n.is_read ? "bg-transparent" : "bg-gold"}`} />
              <div className="flex-1">
                <p className={`text-[14px] ${n.is_read ? "text-[#4A443B]" : "text-ink"}`}>
                  {n.title}
                  {!n.is_read ? <span className="sr-only"> {t("account.unread", "(unread)")}</span> : null}
                </p>
                <p className="mt-1 text-[13px] leading-6 text-[#5E5A52]">{n.message}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-[#5E5A52]">
                  {date(n.created_at, { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
              {!n.is_read ? (
                <button type="button" onClick={() => void dispatch(markNotificationRead(n.id))} className={linkButton}>
                  {t("account.mark_read", "Mark read")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("account.caught_up_title", "You’re all caught up")} body={t("account.caught_up_body", "Order updates will appear here.")} />
      )}
      <InfiniteLoader
        hasMore={Boolean(meta?.hasNextPage)}
        paused={error}
        isLoading={isLoading}
        onLoadMore={loadMore}
        total={meta?.totalItems}
        shown={items.length}
        noun={t("account.notifications_noun", "notifications")}
      />
    </section>
  );
}
