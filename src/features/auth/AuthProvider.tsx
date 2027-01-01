"use client";
import {
  Fragment,
  useRef,
  useSyncExternalStore,
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  reauthenticateWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { waitForPendingWrites } from "firebase/firestore";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "../../components/ui/controls";
import { DeletionComplete } from "./DeletionComplete";
import { EntrySync } from "../records/sync";

import { getClientAuth, getClientDb } from "../../lib/firebase";
import { useToday } from "../home/useToday";
import { localDay } from "../records/entries";

type AuthState = Pick<ReturnType<typeof useToday>, "today" | "addGuest"> & {
  user: User | null;
  busy: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  verifyDeletion: () => Promise<string>;
  deleteAccount: (token: string) => Promise<void>;
  sync: EntrySync;
};
const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { today, reset, addGuest } = useToday();
  const [deleted, setDeleted] = useState(false);
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [sync, setSync] = useState(() => new EntrySync());
  const status = useSyncExternalStore(sync.subscribe, sync.snapshot, sync.snapshot);
  const attempt = useRef<symbol | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  useEffect(() => {
    const update = () => sync.setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [sync]);
  const [confirmDay, setConfirmDay] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let previous: string | null | undefined;
    function receive(next: User | null) {
      if (!active) return;
      const uid = next?.uid ?? null;
      if (previous !== uid) {
        if (next) setDeleted(false);
        reset(!!next);
        setConfirmDay("");
        previous = uid;
        attempt.current = null;
        setWaiting(false);
        setLogoutFailed(false);
        setBusy(false);
        setSync(new EntrySync());
        setError("");
      }
      setUser(next);
    }
    function failed() {
      if (!active) return;
      receive(null);
      setError("認証状態を確認できません。再読み込みしてください。");
    }
    try {
      const auth = getClientAuth();
      if (!auth) {
        receive(null);
        return;
      }
      const unsubscribe = onAuthStateChanged(auth, receive, failed);
      return () => {
        active = false;
        unsubscribe();
      };
    } catch {
      failed();
    }
  }, [reset]);

  if (user === undefined)
    return (
      <main className="cp-ui grid min-h-[calc(100dvh-env(safe-area-inset-top))] place-items-center">
        <p role="status" className="text-[26px] font-extrabold tracking-tight text-[var(--action)]">
          CalPlog<span className="sr-only"> 読み込み中</span>
        </p>
      </main>
    );

  async function login() {
    if (busy || user !== null) return;
    setError("");
    if (today.day === localDay() && today.rows.length) {
      setConfirmDay(today.day);
      return;
    }
    await authenticate();
  }
  async function authenticate() {
    if (user !== null || busy) return;
    setConfirmDay("");
    setBusy(true);
    try {
      const auth = getClientAuth();
      if (!auth) {
        setError("ログインの設定がありません。ゲストのまま計算できます。");
        return;
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    } catch (reason) {
      const code = reason instanceof Error && "code" in reason ? reason.code : "";
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request")
        setError(
          today.rows.length
            ? "ログインできませんでした。入力は残っています。"
            : "ログインできませんでした。もう一度お試しください。",
        );
    } finally {
      setBusy(false);
    }
  }

  function cancelWait() {
    attempt.current = null;
    sync.unlock();
    setWaiting(false);
    setBusy(false);
  }
  async function logout() {
    if (!user || busy || attempt.current) return;
    const token = Symbol();
    attempt.current = token;
    setError("");
    setBusy(true);
    setLogoutFailed(false);
    setWaiting(true);
    try {
      const auth = getClientAuth();
      if (!auth || auth.currentUser?.uid !== user.uid) throw new Error("Session changed");
      await sync.drain(() => waitForPendingWrites(getClientDb()));
      if (attempt.current !== token || auth.currentUser?.uid !== user.uid) return;
      setWaiting(false);
      await signOut(auth);
    } catch {
      if (attempt.current === token) setLogoutFailed(true);
    } finally {
      if (attempt.current === token) cancelWait();
    }
  }
  async function verifyDeletion() {
    const auth = getClientAuth();
    if (!user || busy || !auth || auth.currentUser?.uid !== user.uid)
      throw new Error("Session changed");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await reauthenticateWithPopup(user, provider);
    if (result.user.uid !== user.uid || auth.currentUser?.uid !== user.uid)
      throw new Error("Session changed");
    return result.user.getIdToken(true);
  }

  async function deleteAccount(token: string) {
    const auth = getClientAuth();
    if (!auth || !user || auth.currentUser?.uid !== user.uid || busy || attempt.current)
      throw new Error("Session changed");
    const operation = Symbol();
    attempt.current = operation;
    setBusy(true);
    try {
      await sync.drain(() => waitForPendingWrites(getClientDb()));
      if (attempt.current !== operation || auth.currentUser?.uid !== user.uid)
        throw new Error("Session changed");
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token, "X-CalPlog-Confirm": "delete" },
        redirect: "error",
      });
      if (response.status !== 204) throw new Error("Deletion not confirmed");
      if (auth.currentUser?.uid !== user.uid) return;
      reset(true);
      await signOut(auth);
      if (!auth.currentUser) setDeleted(true);
    } finally {
      if (attempt.current === operation) {
        attempt.current = null;
        sync.unlock();
        setBusy(false);
      }
    }
  }
  if (deleted && !user) return <DeletionComplete />;
  const labels = {
    idle: "",
    saving: "保存中…",
    waiting: "同期待ちです。接続が戻るまでこの画面を開いたままにしてください。",
    saved: "保存済み",
    failed: "保存に失敗しました。",
  };
  return (
    <AuthContext.Provider
      value={{ today, addGuest, user, login, logout, busy, sync, verifyDeletion, deleteAccount }}
    >
      {error && (
        <p className="cp-ui auth-alert" role="alert">
          {error}
        </p>
      )}
      {user && !waiting && !logoutFailed && status !== "idle" && (
        <div className="cp-ui text-center p-2">
          <span role="status">{labels[status]}</span>
          {status === "failed" && (
            <button className="underline p-2" onClick={() => sync.retry()}>
              保存を再試行
            </button>
          )}
        </div>
      )}
      <Dialog.Root
        open={!!user && (waiting || logoutFailed)}
        onOpenChange={(open) => {
          if (open) return;
          if (waiting) cancelWait();
          setLogoutFailed(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="cp-backdrop" />
          <Dialog.Content className="cp-ui cp-modal text-center" data-kind="sheet">
            <Dialog.Title className="mt-7 text-xl font-bold">
              {logoutFailed ? "ログアウトできませんでした" : "同期待ちの記録があります"}
            </Dialog.Title>
            <Dialog.Description
              role={logoutFailed ? "alert" : undefined}
              className="my-9 text-[15px] leading-[27px]"
            >
              {logoutFailed ? (
                "接続を確認して、保存とログアウトを再試行してください。"
              ) : (
                <>
                  通信が戻ると自動で保存し、
                  <br />
                  その後にログアウトします。
                  <span className="block mt-10 text-[13px] text-[var(--secondary)]">
                    保存が終わるまでアプリを開いておいてください。
                  </span>
                </>
              )}
            </Dialog.Description>
            {logoutFailed && (
              <Button
                onClick={() => {
                  sync.retry();
                  void logout();
                }}
              >
                再試行
              </Button>
            )}
            <Dialog.Close asChild>
              <Button tone={logoutFailed ? "text" : "primary"}>ログアウトを取り消す</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root
        open={user === null && confirmDay === today.day && today.rows.length > 0}
        onOpenChange={(open) => {
          if (!open) setConfirmDay("");
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="cp-backdrop" />
          <Dialog.Content className="cp-ui cp-modal text-center" data-kind="sheet">
            <Dialog.Title className="text-[21px] font-bold mt-9">ログインしますか？</Dialog.Title>
            <Dialog.Description className="mt-8 mb-12 leading-7 font-medium">
              ログインすると、現在の入力内容は
              <br />
              削除されます。
              <span className="block mt-7 text-sm font-normal text-[var(--secondary)]">
                今日の{today.rows.length}件はアカウントに引き継がれません。
              </span>
            </Dialog.Description>
            <div className="grid gap-5">
              <Button onClick={authenticate}>ログインする</Button>
              <Dialog.Close asChild>
                <Button tone="text" className="text-[var(--ink)]!">
                  キャンセル
                </Button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Fragment key={user?.uid ?? "guest"}>{children}</Fragment>
    </AuthContext.Provider>
  );
}
