"use client";

import { useState } from "react";
import { KeyRound, Palette, ShieldCheck, UserRound } from "lucide-react";
import { useAppearance } from "@/components/admin/appearance";
import AppearancePanel, { APPEARANCE_LABELS } from "@/components/admin/appearance/AppearancePanel";
import ChangePasswordDrawer from "@/components/admin/ChangePasswordDrawer";
import { DetailRows, FormGrid, TextField } from "@/components/admin/form";
import { tm, useAdminT } from "@/components/admin/i18n";
import { MistSparkles } from "@/components/admin/PerfumeSprayArt";
import { Alert, Badge, Button, Card, CardHeader, PageHeader, formatDate } from "@/components/admin/ui";
import { selectCmsAuth, selectStaffIsSavingProfile, selectStaffProfileError, updateStaffProfile } from "@/slice/CmsAuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { AuthUser } from "@/types/models";

function ProfileForm({ user }: { user: AuthUser }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const isSaving = useAppSelector(selectStaffIsSavingProfile);
  const error = useAppSelector(selectStaffProfileError);
  const [form, setForm] = useState({ name: user.name ?? "" });
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<typeof form>) => (setForm((f) => ({ ...f, ...patch })), setSaved(false));

  async function save() {
    // The API accepts only the name; email and role are managed by a Super Admin.
    const result = await dispatch(updateStaffProfile({ name: form.name.trim() }));
    setSaved(updateStaffProfile.fulfilled.match(result));
  }

  return (
    <Card>
      <CardHeader title={t("profile.personal_info", "Personal information")} icon={<UserRound className="h-4 w-4" />} />
      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {error ? <Alert>{error}</Alert> : null}
        {saved ? <Alert tone="green">{t("profile.saved", "Profile saved.")}</Alert> : null}
        <FormGrid>
          <TextField label={t("profile.full_name", "Full name")} required maxLength={150} value={form.name} onChange={(v) => set({ name: v })} autoComplete="name" />
          <TextField label={t("common.email", "Email")} value={user.email} onChange={() => undefined} disabled hint={t("profile.email_hint", "Ask a Super Admin to change your sign-in email.")} />
        </FormGrid>
        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving || !form.name.trim()}>{isSaving ? t("common.saving", "Saving…") : t("common.save_changes", "Save changes")}</Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const t = useAdminT();
  const { user, role } = useAppSelector(selectCmsAuth);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { prefs } = useAppearance();
  if (!user) return null;
  const name = user.name || user.email;

  return (
    <>
      <PageHeader title={t("profile.title", "My profile")} crumb={t("profile.title", "My profile")} description={t("profile.description", "How you appear to the rest of the team, and how you sign in.")} />
      <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="relative h-fit overflow-hidden p-6 text-center">
          <MistSparkles className="pointer-events-none absolute end-4 top-3 h-10 w-20 opacity-80" />
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-[#E9D9B6] via-[#C9A86A] to-[#8A6A35] font-[family-name:var(--font-cms-display)] text-4xl text-white shadow-[0_14px_30px_-14px_rgba(138,106,53,0.9)] ring-8 ring-[#F6EEDD]">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <h2 className="mt-4 font-[family-name:var(--font-cms-display)] text-2xl">{name}</h2>
          <p className="mt-1 text-[13px] text-[#8A6A35]">{role?.name || t("topbar.user.staff", "Staff")}</p>
          <div className="mt-3 flex justify-center gap-2">
            {role ? <Badge tone="gold">{role.name}</Badge> : <Badge>{t("topbar.user.no_role", "No role")}</Badge>}
            <Badge tone={user.is_active ? "green" : "neutral"}>{user.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")}</Badge>
          </div>
          <div className="mt-5 text-start">
            <DetailRows
              rows={[
                { label: t("common.email", "Email"), value: <span dir="ltr">{user.email}</span> },
                { label: t("profile.member_since", "Member since"), value: formatDate(user.created_at) },
                { label: t("profile.last_sign_in", "Last sign in"), value: formatDate(user.last_login_at) },
              ]}
            />
          </div>
        </Card>

        <div className="space-y-5">
          <ProfileForm key={user.id} user={user} />
          <Card>
            <CardHeader title={t("appearance.title", "Appearance")} icon={<Palette className="h-4 w-4" />} />
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <p className="font-medium">{t("profile.personal_appearance", "Personal appearance")}</p>
                <p className="mt-1 text-[13px] text-[#5E5A52]">
                  {[
                    t("profile.summary.theme", "{value} theme", { value: tm(t, APPEARANCE_LABELS.theme[prefs.theme]) }),
                    t("profile.summary.accent", "{value} accent", { value: tm(t, APPEARANCE_LABELS.accent[prefs.accent]) }),
                    t("profile.summary.glass", "{value} surfaces", { value: tm(t, APPEARANCE_LABELS.glass[prefs.glass]) }),
                    tm(t, APPEARANCE_LABELS.density[prefs.density]),
                  ].join(" · ")}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setAppearanceOpen(true)}>
                <Palette className="h-4 w-4" aria-hidden="true" />
                {t("profile.customise", "Customise")}
              </Button>
            </div>
          </Card>
          <Card>
            <CardHeader title={t("profile.security", "Security")} icon={<ShieldCheck className="h-4 w-4" />} />
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <p className="font-medium">{t("profile.password", "Password")}</p>
                <p className="mt-1 text-[13px] text-[#5E5A52]">{t("profile.password_hint", "Changing it signs you out on your other devices.")}</p>
              </div>
              <Button variant="secondary" onClick={() => setPasswordOpen(true)}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {t("topbar.user.change_password", "Change password")}
              </Button>
            </div>
          </Card>
        </div>
      </div>
      {passwordOpen ? <ChangePasswordDrawer onClose={() => setPasswordOpen(false)} /> : null}
      {appearanceOpen ? <AppearancePanel onClose={() => setAppearanceOpen(false)} /> : null}
    </>
  );
}
