"use client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";

export default function DeleteAccount() {
  const { user } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <main className="mx-auto max-w-xl min-h-dvh px-[var(--gutter)] pt-3 pb-8">
        <header className="relative flex min-h-11 justify-center items-center">
          <Link
            aria-label="マイページに戻る"
            className="absolute -left-2 flex items-center size-11 text-[var(--action)]"
            href="/mypage"
          >
            <ChevronLeft />
          </Link>
          <h1 className="font-bold text-[19px]">アカウントとデータの削除</h1>
        </header>
        <p className="mt-10 text-sm text-[var(--secondary)]">削除するアカウント</p>
        <p className="mt-3 text-xl font-semibold pb-6 border-b border-[var(--rule)]">
          {user.email || user.displayName || "ログイン中のアカウント"}
        </p>
        <h2 className="mt-7 text-lg font-bold">削除されるもの</h2>
        <ul className="list-disc pl-[22px] marker:text-[var(--secondary)] mt-5 space-y-[18px] text-[15px]">
          <li>CalPlogのアカウントとプロフィール</li>
          <li>食事・体重の記録と目標の履歴</li>
          <li>マイ食材・マイメニュー・お気に入り</li>
          <li>入力履歴・分量の設定</li>
        </ul>
        <aside className="mt-8 p-4 rounded-[14px] bg-[var(--field)] text-sm">
          Googleアカウントは残ります。
          <p className="mt-3 text-[13px] text-[var(--secondary)]">
            ホーム画面からアプリを取り除くだけでは、CalPlogの記録は消えません。
          </p>
        </aside>
        <p className="mt-9 font-semibold text-[var(--danger)]">削除後は元に戻せません。</p>
        <p className="mt-3 mb-10 text-sm text-[var(--secondary)]">
          現在、退会手続きは準備中です。アカウントとデータは削除されていません。
        </p>
        <Link href="/mypage" data-tone="primary" className="cp-button">
          マイページに戻る
        </Link>
      </main>
    </Surface>
  );
}
