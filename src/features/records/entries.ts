import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  type Firestore,
  type FirestoreError,
} from "firebase/firestore";

export type Entry = {
  foodId?: string;
  standard?: number;
  date: string;
  name: string;
  calories: number;
  protein: number;
  quantity: number;
  unit: "g" | "ml" | "個" | "杯" | "食" | "パック" | "本" | "枚";
};
export type SaveMeal = (
  entry: Entry,
  id: string,
  action: "add" | "edit" | "delete",
  registration?: import("../library/model").Registration,
) => boolean;
export type SavedEntry = Entry & { id: string };

export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function entryWrite(
  db: Firestore,
  uid: string,
  entry: Entry,
  id: string = crypto.randomUUID(),
) {
  const snapshot = { ...entry };
  const target = doc(db, "users", uid, "entries", snapshot.date + "_" + id);
  return { key: target.id, run: () => setDoc(target, snapshot) };
}

export function subscribeEntries(
  db: Firestore,
  uid: string,
  day: string | null,
  receive: (rows: SavedEntry[]) => void,
  fail: (error: FirestoreError) => void,
) {
  const ref = collection(db, "users", uid, "entries");
  const selection =
    day === null ? query(ref, orderBy("date", "desc")) : query(ref, where("date", "==", day));
  return onSnapshot(
    selection,
    (snapshot) => receive(snapshot.docs.map((row) => ({ ...(row.data() as Entry), id: row.id }))),
    fail,
  );
}
