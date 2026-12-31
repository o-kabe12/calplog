"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { connectFirestoreEmulator, doc, setDoc } from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import { EntrySync } from "@/features/records/sync";
import { useToday } from "@/features/home/useToday";

const uid = "calendar-member";
const sync = new EntrySync();
const session = createContext<ReturnType<typeof useToday> | null>(null);
export function useAuth() {
  const state = useContext(session)!;
  return {
    ...state,
    today: { ...state.today, day: "2024-03-19" },
    user: { uid, displayName: "Test", email: "test@example.com" },
    sync,
    busy: false,
    login: () => {},
    logout: () => {},
  };
}
async function prepare() {
  const db = getClientDb();
  connectFirestoreEmulator(db, "127.0.0.1", 8080, { mockUserToken: { sub: uid } });
  await Promise.all([
    setDoc(doc(db, "users", uid, "goals", "2024-02-01"), { calories: 1800, protein: 120 }),
    setDoc(doc(db, "users", uid, "weights", "2024-03-11"), { kg: 70.7 }),
  ]);
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const state = useToday();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void prepare().then(() => setReady(true));
  }, []);
  return ready ? <session.Provider value={state}>{children}</session.Provider> : null;
}
