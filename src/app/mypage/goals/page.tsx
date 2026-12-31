"use client";
import { redirect } from "next/navigation";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";
import { useGoalEditor } from "@/features/goals/useGoalEditor";
import { GoalForm } from "@/features/goals/GoalForm";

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
  const { state, busy, save } = useGoalEditor(uid, day);
  if (state?.error) return <p role="alert">目標を読み込めませんでした。</p>;
  if (!state) return <p role="status">読み込み中…</p>;
  return <GoalForm busy={busy} goals={state.goals} save={save} />;
}
