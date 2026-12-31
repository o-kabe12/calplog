"use client";
import { redirect, useRouter } from "next/navigation";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";
import { useGoals, writeGoals } from "@/features/goals/useGoals";
import { GoalForm } from "@/features/goals/GoalForm";
import { getClientDb } from "@/lib/firebase";
import { localDay } from "@/features/records/entries";

export default function Page() {
  const { user, today } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <Editor key={user.uid + today.day} uid={user.uid} day={today.day} />
    </Surface>
  );
}
function Editor({ uid, day }: { uid: string; day: string }) {
  const router = useRouter();
  const state = useGoals(uid, day);
  const { busy, sync } = useAuth();
  if (state?.error) return <p role="alert">目標を読み込めませんでした。</p>;
  if (!state) return <p role="status">読み込み中…</p>;
  return (
    <GoalForm
      busy={busy}
      goals={state.goals}
      save={(values) => {
        if (
          busy ||
          day !== localDay() ||
          !sync.save("goals_" + day, () => writeGoals(getClientDb(), uid, day, values), true)
        )
          return false;
        router.replace("/mypage");
        return true;
      }}
    />
  );
}
