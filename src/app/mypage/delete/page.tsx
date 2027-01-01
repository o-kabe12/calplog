"use client";
import { useState, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/controls";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";

export default function DeleteAccount() {
  const { user, verifyDeletion, deleteAccount, busy, sync } = useAuth();
  const [token, setToken] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  async function verify() {
    if (running.current) return;
    running.current = true;
    setChecking(true);
    setError("");
    try {
      setToken(await verifyDeletion());
    } catch {
      setError("本人確認が完了しませんでした。ログイン中と同じGoogleアカウントでお試しください。");
    } finally {
      setChecking(false);
      running.current = false;
    }
  }
  async function remove() {
    if (!token || running.current) return;
    if (!navigator.onLine || !["idle", "saved"].includes(sync.snapshot())) {
      setToken("");
      setError("接続と保存状態を確認してから、もう一度本人確認を行ってください。");
      return;
    }
    running.current = true;
    try {
      await deleteAccount(token);
    } catch {
      setToken("");
      setError(
        "削除の完了を確認できませんでした。一部のデータが削除された可能性があります。接続を確認し、もう一度本人確認からお試しください。",
      );
    } finally {
      running.current = false;
    }
  }
  if (!user) redirect("/");
  return (
    <Surface>
      <main className="mx-auto max-w-xl min-h-dvh px-[var(--gutter)] pt-3 pb-[calc(18px+env(safe-area-inset-bottom))] flex flex-col">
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
            ホーム画面からアプリを取り除くだけでは、
            <br />
            CalPlogの記録は消えません。
          </p>
        </aside>
        <p className="mt-9 font-semibold text-[var(--danger)]">削除後は元に戻せません。</p>
        <p className="mt-3 mb-10 text-sm text-[var(--secondary)]">
          本人確認の後に、最後の確認画面が開きます。
        </p>
        {error && (
          <p role="alert" className="text-sm text-[var(--danger)] mb-4">
            {error}
          </p>
        )}
        <Button className="mt-auto" onClick={verify} disabled={checking || busy}>
          {checking ? "本人確認中…" : "Googleで本人確認に進む"}
        </Button>
        <Dialog.Root
          open={!!token}
          onOpenChange={(open) => {
            if (!open && !busy) setToken("");
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="cp-backdrop" />
            <Dialog.Content
              data-kind="sheet"
              className="cp-ui cp-modal text-center"
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                document.getElementById("cancel-delete")?.focus();
              }}
            >
              <Dialog.Title className="text-[21px] font-bold mt-9">
                すべて削除しますか？
              </Dialog.Title>
              <p className="mt-5 text-[15px] font-semibold">
                {user.email || user.displayName || "ログイン中のアカウント"}
              </p>
              <Dialog.Description className="text-sm leading-[25px] text-[var(--secondary)] mt-7 mb-11">
                このアカウントのCalPlogのデータは
                <br />
                削除すると復元できません。
              </Dialog.Description>
              <Button
                className="bg-[var(--danger)]! text-[var(--surface)]!"
                disabled={busy}
                onClick={remove}
              >
                {busy ? "削除中…" : "アカウントとデータを削除"}
              </Button>
              <Dialog.Close id="cancel-delete" className="w-full mt-5 font-medium" disabled={busy}>
                キャンセル
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </main>
    </Surface>
  );
}
