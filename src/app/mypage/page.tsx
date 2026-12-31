"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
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
        <Link href="/mypage/profile" className="cp-row justify-between font-semibold">
          プロフィール
          <ChevronRight size={19} />
        </Link>
        <h2 className="cp-muted mt-10">食事の管理</h2>
        <Link href="/mypage/foods" className="cp-row justify-between font-semibold">
          マイ食材
          <ChevronRight size={19} />
        </Link>
        <Link href="/mypage/menus" className="cp-row justify-between mb-8 font-semibold">
          マイメニュー
          <ChevronRight size={19} />
        </Link>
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
