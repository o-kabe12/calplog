"use client";
import { redirect } from "next/navigation";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";
import { useProfile } from "@/features/profile/useProfile";
import { useWeight } from "@/features/profile/useWeight";
import { useGoalEditor } from "@/features/goals/useGoalEditor";
import { Comparison } from "@/features/goals/Comparison";

export default function Page() {
  const { user, today } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <Suggestions key={user.uid + today.day} uid={user.uid} day={today.day} />
    </Surface>
  );
}
function Suggestions({ uid, day }: { uid: string; day: string }) {
  const profile = useProfile(uid);
  const weight = useWeight(uid, day);
  const { state, busy, save } = useGoalEditor(uid, day);
  if (state?.error || weight?.error || profile?.error)
    return (
      <p role="alert">
        プロフィールまたは目標を読み込めませんでした。<a href="/mypage/goals">目標を手動で設定</a>
      </p>
    );
  if (!state || !weight || !profile) return <p role="status">読み込み中…</p>;
  return (
    <Comparison
      profile={profile.profile}
      kg={weight.weight?.kg}
      current={state.goals}
      busy={busy}
      save={save}
    />
  );
}
