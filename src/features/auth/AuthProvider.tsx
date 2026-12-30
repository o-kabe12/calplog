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
  signOut,
  type User,
} from "firebase/auth";
import { waitForPendingWrites } from "firebase/firestore";
import { EntrySync } from "../records/sync";

import { getClientAuth, getClientDb } from "../../lib/firebase";
import {
  startGuest,
  startMember,
  hasGuestInput,
  refreshGuestDay,
} from "../../lib/foodCalculatorStore";

type AuthState = {
  user: User | null;
  busy: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  sync: EntrySync;
};
const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [sync, setSync] = useState(() => new EntrySync());
  const status = useSyncExternalStore(sync.subscribe, sync.snapshot, sync.snapshot);
  const attempt = useRef<symbol | null>(null);
  const [waiting, setWaiting] = useState(false);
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let previous: string | null | undefined;
    function receive(next: User | null) {
      if (!active) return;
      const uid = next?.uid ?? null;
      if (previous !== uid) {
        if (next) startMember();
        else startGuest();
        previous = uid;
        attempt.current = null;
        setWaiting(false);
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
  }, []);

  useEffect(() => {
    if (user !== null) return;
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      refreshGuestDay();
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, midnight.getTime() - now.getTime());
    }
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [user]);

  if (user === undefined) return <p role="status">読み込み中...</p>;

  async function login() {
    if (busy || user !== null) return;
    setError("");
    if (
      hasGuestInput() &&
      !window.confirm("今日の入力はログイン後に引き継がれません。ログインしますか？")
    )
      return;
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
        setError("ログインできませんでした。もう一度お試しください。");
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
    setWaiting(true);
    try {
      const auth = getClientAuth();
      if (!auth || auth.currentUser?.uid !== user.uid) return;
      await sync.drain(() => waitForPendingWrites(getClientDb()));
      if (attempt.current !== token || auth.currentUser?.uid !== user.uid) return;
      setWaiting(false);
      await signOut(auth);
    } catch {
      if (attempt.current === token)
        setError("同期またはログアウトに失敗しました。接続を確認して再試行してください。");
    } finally {
      if (attempt.current === token) cancelWait();
    }
  }
  const labels = {
    idle: "",
    saving: "保存中…",
    waiting: "同期待ちです。接続が戻るまでこの画面を開いたままにしてください。",
    saved: "保存済み",
    failed: "保存に失敗しました。",
  };
  return (
    <AuthContext.Provider value={{ user, login, logout, busy, sync }}>
      {error && (
        <p className="bg-white p-3 text-center text-red-800" role="alert">
          {error}
        </p>
      )}
      {user && (waiting || status !== "idle") && (
        <div className="bg-white text-center text-gray-900 p-2">
          <span role="status">{waiting ? "同期後にログアウトします。" : labels[status]}</span>
          {waiting ? (
            <button className="underline p-2" onClick={cancelWait}>
              待機を取り消す
            </button>
          ) : (
            status === "failed" && (
              <button
                className="underline p-2"
                onClick={() => {
                  setError("");
                  sync.retry();
                }}
              >
                保存を再試行
              </button>
            )
          )}
        </div>
      )}
      <Fragment key={user?.uid ?? "guest"}>{children}</Fragment>
    </AuthContext.Provider>
  );
}
