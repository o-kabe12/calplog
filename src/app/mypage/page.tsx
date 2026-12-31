"use client";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import { useAuth } from "@/features/auth/AuthProvider";
import { Navigation, dock } from "@/features/home/Navigation";
import { Surface } from "@/components/ui/overlay";
import { useGoals } from "@/features/goals/useGoals";
import { metrics, labels, units } from "@/features/goals/model";

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="shrink-0 bg-current"
      style={{ width: size, height: size, mask: "url(/mypage-" + name + ".svg) center no-repeat" }}
    />
  );
}
function GoalsCard({ uid, day }: { uid: string; day: string }) {
  const state = useGoals(uid, day);
  return (
    <section className="mt-7 bg-[var(--soft)] rounded-[18px] p-[18px] min-h-[151px]">
      <header className="flex items-center justify-between">
        <h2 className="font-semibold">1日の目標</h2>
        <Link
          href="/mypage/goals"
          aria-label="1日の目標を編集"
          className="flex items-center justify-center gap-2 text-[var(--action)] text-sm font-semibold py-3 -my-3"
        >
          <Icon name="edit" size={17} />
          編集
        </Link>
      </header>
      {state?.error ? (
        <p role="alert">目標を読み込めませんでした。</p>
      ) : !state ? (
        <p role="status">読み込み中…</p>
      ) : (
        <dl className="mt-6 grid grid-cols-2 divide-x divide-[var(--rule)]">
          {metrics.map((key) => {
            const value = state.goals[key];
            return (
              <div key={key} className="first:pr-2 last:pl-[18px]">
                <dt className="text-[13px] font-medium text-[var(--secondary)]">{labels[key]}</dt>
                <dd className="flex flex-wrap items-baseline gap-x-1 mt-1">
                  {value === null ? (
                    <span className="text-[19px] font-medium text-[var(--secondary)] mt-1">
                      未設定
                    </span>
                  ) : (
                    <>
                      <strong className="text-[clamp(1.5rem,7.7vw,30px)] tracking-tight">
                        {value.toLocaleString("ja-JP", { maximumSignificantDigits: 15 })}
                      </strong>
                      <span className="cp-muted">{units[key]}</span>
                    </>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}
const row =
  "flex items-center gap-4 w-full min-h-[61px]! px-0.5 border-b border-[var(--rule)] font-medium";
export default function MyPage() {
  const { user, busy, logout, today } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <main className="min-h-dvh max-w-xl mx-auto px-[var(--gutter)] pt-3 pb-[calc(90px+env(safe-area-inset-bottom))]">
        <h1 className="text-[26px] font-bold mb-9">マイページ</h1>
        <Link href="/mypage/profile" className="flex items-center gap-4">
          <span className="size-[50px] grid place-items-center shrink-0 rounded-full bg-[var(--soft)] text-[var(--action)]">
            <Icon name="profile" size={27} />
          </span>
          <span className="flex-1 min-w-0 font-semibold">
            プロフィール
            <span className="block text-[13px] font-normal mt-1 text-[var(--secondary)]">
              {user.email || user.displayName || "未設定"}
            </span>
          </span>
          <ChevronRight className="text-[var(--secondary)]" size={20} />
        </Link>
        <GoalsCard uid={user.uid} day={today.day} />
        <h2 className="text-[13px] font-semibold text-[var(--secondary)] mt-8 mb-2">食事の管理</h2>
        {(["foods", "menus"] as const).map((name) => (
          <Link key={name} href={"/mypage/" + name} className={row}>
            <Icon name={name} />
            {name === "foods" ? "マイ食材" : "マイメニュー"}
            <ChevronRight className="ml-auto text-[var(--secondary)]" size={18} />
          </Link>
        ))}
        <Link href="/mypage/guide" className={row + " mt-[13px]"}>
          <svg
            aria-hidden
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--action)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.9"
          >
            <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
          </svg>
          使い方ガイド
          <ChevronRight className="ml-auto text-[var(--secondary)]" size={18} />
        </Link>
        <Dialog.Root>
          <Dialog.Trigger className={row} disabled={busy}>
            <Icon name="logout" />
            ログアウト
            <ChevronRight className="ml-auto text-[var(--secondary)]" size={18} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="cp-backdrop" />
            <Dialog.Content className="cp-ui cp-modal text-center" data-kind="sheet">
              <Dialog.Title className="mt-9 text-[21px] font-bold">
                ログアウトしますか？
              </Dialog.Title>
              <Dialog.Description className="mt-6 mb-8 text-sm leading-6 text-[var(--secondary)]">
                保存済みの記録は次回のログイン後も
                <br />
                確認できます。
              </Dialog.Description>
              <Dialog.Close
                className="cp-button bg-[var(--danger)]! text-[var(--surface)]!"
                data-tone="primary"
                onClick={logout}
              >
                ログアウト
              </Dialog.Close>
              <Dialog.Close className="w-full mt-3 text-[15px] font-medium">
                キャンセル
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link
          className="flex items-center justify-center mt-3 min-h-12 text-sm font-medium text-[var(--danger)]"
          href="/mypage/delete"
        >
          アカウントとデータを削除
        </Link>
      </main>
      <div className={dock}>
        <Navigation />
      </div>
    </Surface>
  );
}
