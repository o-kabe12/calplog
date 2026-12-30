import { prepareRows, writeRows, type MealItem } from "../menus/storage";
import { validEntry } from "./useToday";
import { useLibrary } from "../library/useLibrary";
import { recordMeal } from "../library/storage";
import { useEffect, useState } from "react";
import {
  collection,
  doc,
  deleteDoc,
  setDoc,
  documentId,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { getClientDb } from "../../lib/firebase";
import { localDay, type SaveMeal } from "../records/entries";
import { useEntries } from "../records/useEntries";
import { useAuth } from "../auth/AuthProvider";

export type Goals = { calories?: number | null; protein?: number | null };
export function useMemberDay(uid: string, day: string) {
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
  const actions = useMealWrites(uid, day);
  return { ...entries, goals, weight, failed, ...actions };
}
export function useMealWrites(uid: string, day: string) {
  const { sync, busy } = useAuth();
  const [weights, setWeights] = useState<Record<string, number>>({});
  useEffect(
    () =>
      onSnapshot(
        collection(getClientDb(), "users", uid, "portions"),
        (snap) => {
          setWeights(Object.fromEntries(snap.docs.map((d) => [d.id, d.data().grams])));
        },
        () => setWeights({}),
      ),
    [uid],
  );
  const library = useLibrary(uid);
  const add: SaveMeal = (entry, id, action, registration) => {
    if (busy || entry.date !== day || day > localDay() || !id.startsWith(day + "_")) return false;
    const target = doc(getClientDb(), "users", uid, "entries", id);
    if (action === "add" && registration)
      return sync.save(id, () => recordMeal(target.firestore, uid, id, entry, registration));
    return sync.save(
      id,
      () => (action === "delete" ? deleteDoc(target) : setDoc(target, entry)),
      action !== "add",
    );
  };
  function remember(key: string, grams: number) {
    const target = doc(getClientDb(), "users", uid, "portions", key);
    return !busy && sync.save("portion_" + key, () => setDoc(target, { grams }), true);
  }
  const groups = {
    uid,
    add: (items: MealItem[]) => {
      if (busy || day > localDay() || !items.length) return null;
      const rows = prepareRows(day, items);
      if (!rows.every(validEntry)) return null;
      return sync.save("group_" + rows[0].id, () => writeRows(getClientDb(), uid, rows))
        ? rows
        : null;
    },
  };
  return { add, weights, remember, library, groups };
}
