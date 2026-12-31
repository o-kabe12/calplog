"use client";
import { redirect } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";
import { ProfileForm, type Profile } from "@/features/profile/ProfileForm";
import { useWeight } from "@/features/profile/useWeight";
import { saveWeight } from "@/features/profile/weight";
import { getClientDb } from "@/lib/firebase";

export default function Page() {
  const { user, today } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <ProfileSettings key={user.uid + today.day} uid={user.uid} day={today.day} />
    </Surface>
  );
}
function ProfileSettings({ uid, day }: { uid: string; day: string }) {
  const { busy, sync } = useAuth();
  const [state, set] = useState<{ profile?: Profile; error?: boolean }>();
  const result = useWeight(uid, day);
  useEffect(
    () =>
      onSnapshot(
        doc(getClientDb(), "users", uid, "settings", "profile"),
        (s) => set({ profile: s.data() as Profile | undefined }),
        () => set({ error: true }),
      ),
    [uid],
  );
  if (state?.error || result?.error)
    return <p role="alert">プロフィールを読み込めませんでした。</p>;
  if (!state || !result) return <p role="status">読み込み中…</p>;
  return (
    <ProfileForm
      profile={state.profile}
      kg={result.weight?.kg}
      busy={busy}
      save={(profile, kg) => {
        const db = getClientDb();
        if (busy || (kg !== undefined && !saveWeight(sync, db, uid, day, kg))) return false;
        return sync.save(
          "profile",
          () => setDoc(doc(db, "users", uid, "settings", "profile"), profile),
          true,
        );
      }}
    />
  );
}
