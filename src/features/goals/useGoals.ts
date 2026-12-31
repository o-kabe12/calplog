import { useState, useEffect } from "react";
import { doc, setDoc, type Firestore } from "firebase/firestore";
import { getClientDb } from "../../lib/firebase";
import { subscribeLatest } from "../records/latest";
import { emptyGoals, type Goals } from "./model";

export function writeGoals(db: Firestore, uid: string, day: string, goals: Goals) {
  // Both nulls are an explicit reset, so earlier goals cannot reappear.
  return setDoc(doc(db, "users", uid, "goals", day), goals);
}
export function useGoals(uid: string, day: string) {
  const [state, set] = useState<{ uid: string; day: string; goals: Goals; error?: boolean }>();
  useEffect(
    () =>
      subscribeLatest(
        getClientDb(),
        uid,
        "goals",
        day,
        (row) => set({ uid, day, goals: row ? (row.data() as Goals) : emptyGoals }),
        () => set({ uid, day, goals: emptyGoals, error: true }),
      ),
    [uid, day],
  );
  return state?.uid === uid && state.day === day ? state : undefined;
}
