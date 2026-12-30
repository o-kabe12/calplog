"use client";
import { redirect } from "next/navigation";
import { useAuth } from "@/features/auth/AuthProvider";
import { Navigation, dock } from "@/features/home/Navigation";
import { Surface } from "@/components/ui/overlay";
import { Button } from "@/components/ui/controls";

export default function MyPage() {
  const { user, busy, logout } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <main className="min-h-dvh max-w-xl mx-auto px-[var(--gutter)] py-8">
        <h1 className="text-2xl font-bold mb-8">マイページ</h1>
        <p className="mb-5">{user.displayName || user.email}</p>
        <Button tone="soft" onClick={logout} disabled={busy}>
          ログアウト
        </Button>
      </main>
      <div className={dock}>
        <Navigation />
      </div>
    </Surface>
  );
}
