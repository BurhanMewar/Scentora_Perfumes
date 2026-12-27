"use client";

import { useState } from "react";
import { KeyRound, Palette, ShieldCheck, UserRound } from "lucide-react";
import { useAppearance } from "@/components/admin/appearance";
import AppearancePanel from "@/components/admin/appearance/AppearancePanel";
import ChangePasswordDrawer from "@/components/admin/ChangePasswordDrawer";
import { DetailRows, FormGrid, TextField } from "@/components/admin/form";
import { MistSparkles } from "@/components/admin/PerfumeSprayArt";
import { Alert, Badge, Button, Card, CardHeader, PageHeader, formatDate } from "@/components/admin/ui";
import { selectCmsAuth, selectStaffIsSavingProfile, selectStaffProfileError, updateStaffProfile } from "@/slice/CmsAuthSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { AuthUser } from "@/types/models";

function ProfileForm({ user }: { user: AuthUser }) {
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
      <CardHeader title="Personal information" icon={<UserRound className="h-4 w-4" />} />
      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {error ? <Alert>{error}</Alert> : null}
        {saved ? <Alert tone="green">Profile saved.</Alert> : null}
        <FormGrid>
          <TextField label="Full name" required maxLength={150} value={form.name} onChange={(v) => set({ name: v })} autoComplete="name" />
          <TextField label="Email" value={user.email} onChange={() => undefined} disabled hint="Ask a Super Admin to change your sign-in email." />
        </FormGrid>
        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving || !form.name.trim()}>{isSaving ? "Saving…" : "Save changes"}</Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const { user, role } = useAppSelector(selectCmsAuth);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { prefs } = useAppearance();
  if (!user) return null;
  const name = user.name || user.email;

  return (
    <>
      <PageHeader title="My profile" crumb="My profile" description="How you appear to the rest of the team, and how you sign in." />
      <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="relative h-fit overflow-hidden p-6 text-center">
          <MistSparkles className="pointer-events-none absolute right-4 top-3 h-10 w-20 opacity-80" />
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-[#E9D9B6] via-[#C9A86A] to-[#8A6A35] font-[family-name:var(--font-cms-display)] text-4xl text-white shadow-[0_14px_30px_-14px_rgba(138,106,53,0.9)] ring-8 ring-[#F6EEDD]">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <h2 className="mt-4 font-[family-name:var(--font-cms-display)] text-2xl">{name}</h2>
          <p className="mt-1 text-[13px] text-[#8A6A35]">{role?.name || "Staff"}</p>
          <div className="mt-3 flex justify-center gap-2">
            {role ? <Badge tone="gold">{role.name}</Badge> : <Badge>No role</Badge>}
            <Badge tone={user.is_active ? "green" : "neutral"}>{user.is_active ? "Active" : "Inactive"}</Badge>
          </div>
          <div className="mt-5 text-left">
            <DetailRows
              rows={[
                { label: "Email", value: user.email },
                { label: "Member since", value: formatDate(user.created_at) },
                { label: "Last sign in", value: formatDate(user.last_login_at) },
              ]}
            />
          </div>
        </Card>

        <div className="space-y-5">
          <ProfileForm key={user.id} user={user} />
          <Card>
            <CardHeader title="Appearance" icon={<Palette className="h-4 w-4" />} />
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <p className="font-medium">Personal appearance</p>
                <p className="mt-1 text-[13px] text-[#5E5A52]">
                  {[prefs.theme === "system" ? "System theme" : `${prefs.theme[0].toUpperCase()}${prefs.theme.slice(1)} theme`, `${prefs.accent === "rose" ? "Rose gold" : prefs.accent[0].toUpperCase() + prefs.accent.slice(1)} accent`, `${prefs.glass} surfaces`, prefs.density].join(" · ")}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setAppearanceOpen(true)}>
                <Palette className="h-4 w-4" aria-hidden="true" />
                Customise
              </Button>
            </div>
          </Card>
          <Card>
            <CardHeader title="Security" icon={<ShieldCheck className="h-4 w-4" />} />
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <p className="font-medium">Password</p>
                <p className="mt-1 text-[13px] text-[#5E5A52]">Changing it signs you out on your other devices.</p>
              </div>
              <Button variant="secondary" onClick={() => setPasswordOpen(true)}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Change password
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
