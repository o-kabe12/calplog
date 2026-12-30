import { useEffect, useState } from "react";
import {
  collection,
  documentId,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { getClientDb } from "../../lib/firebase";
import { entryWrite, localDay, type Entry } from "../records/entries";
import { useEntries } from "../records/useEntries";
import { useAuth } from "../auth/AuthProvider";

export type Goals = { calories?: number | null; protein?: number | null };
export function useMemberDay(uid: string, day: string) {
  const { sync, busy } = useAuth();
  const entries = useEntries(uid, day);
  const [goals, setGoals] = useState<Goals>({});
  const [weight, setWeight] = useState<{ date: string; kg: number }>();
  const [failed, setFailed] = useState(false);
  // The parent remounts for every user and local day.
  useEffect(() => {
    function latest(name: string) {
      return query(
        collection(getClientDb(), "users", uid, name),
        where(documentId(), "<=", day),
        orderBy(documentId(), "desc"),
        limit(1),
      );
    }
    const fail = () => setFailed(true);
    const stopGoals = onSnapshot(latest("goals"), (s) => setGoals(s.docs[0]?.data() ?? {}), fail);
    const stopWeight = onSnapshot(
      latest("weights"),
      (s) => {
        const row = s.docs[0];
        setWeight(row ? { date: row.id, kg: row.data().kg } : undefined);
      },
      fail,
    );
    return () => {
      stopGoals();
      stopWeight();
    };
  }, [uid, day]);
  function add(row: Entry) {
    if (busy || row.date !== day || day !== localDay()) return false;
    const write = entryWrite(getClientDb(), uid, row);
    return sync.save(write.key, write.run);
  }
  return { ...entries, goals, weight, failed, add };
}
