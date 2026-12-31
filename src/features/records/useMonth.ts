import { useState, useEffect } from "react";
import { collection, query, where, documentId, onSnapshot } from "firebase/firestore";
import { getClientDb } from "../../lib/firebase";
import { useGoals } from "../goals/useGoals";
import type { Goals } from "../goals/model";
import type { Entry, SavedEntry } from "./entries";
import { buildMonth, monthDates } from "./calendar";

export function useMonth(uid: string, month: string) {
  const { first, last, days, offset } = monthDates(month);
  const start = useGoals(uid, first);
  const [entries, setEntries] = useState<SavedEntry[]>();
  const [changes, setChanges] = useState<Map<string, Goals>>();
  const [error, fail] = useState(false);
  // Calendar is keyed by user and month. Only the first day needs an earlier goal.
  useEffect(() => {
    const db = getClientDb();
    const onError = () => fail(true);
    const stopEntries = onSnapshot(
      query(
        collection(db, "users", uid, "entries"),
        where("date", ">=", first),
        where("date", "<=", last),
      ),
      (snapshot) => setEntries(snapshot.docs.map((d) => ({ ...(d.data() as Entry), id: d.id }))),
      onError,
    );
    const stopGoals = onSnapshot(
      query(
        collection(db, "users", uid, "goals"),
        where(documentId(), ">", first),
        where(documentId(), "<=", last),
      ),
      (snapshot) => setChanges(new Map(snapshot.docs.map((d) => [d.id, d.data() as Goals]))),
      onError,
    );
    return () => {
      stopEntries();
      stopGoals();
    };
  }, [uid, first, last]);
  return {
    offset,
    error: error || start?.error,
    data: entries && changes && start ? buildMonth(days, entries, start.goals, changes) : undefined,
  };
}
