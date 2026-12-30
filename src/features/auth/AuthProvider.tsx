"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { waitForPendingWrites } from "firebase/firestore";
import { SWRConfig } from "swr";
import { toast } from "react-toastify";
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
};
const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required");
  return context;
}
const cache = { provider: () => new Map() };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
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
        toast.dismiss();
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

  async function logout() {
    if (!user || busy) return;
    setError("");
    setBusy(true);
    try {
      const auth = getClientAuth();
      if (!auth || auth.currentUser?.uid !== user.uid) return;
      await waitForPendingWrites(getClientDb());
      if (auth.currentUser?.uid === user.uid) await signOut(auth);
    } catch {
      setError("同期またはログアウトに失敗しました。接続を確認して再試行してください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, busy }}>
      {error && (
        <p className="bg-white p-3 text-center text-red-800" role="alert">
          {error}
        </p>
      )}
      <SWRConfig key={user?.uid ?? "guest"} value={cache}>
        {children}
      </SWRConfig>
    </AuthContext.Provider>
  );
}
