import { doc, setDoc, type Firestore } from "firebase/firestore";
import { z } from "zod";
import type { EntrySync } from "../records/sync";
import { localDay } from "../records/entries";

export type Weight = { date: string; kg: number };
export const kgSchema = z
  .number({ error: "体重を入力してください" })
  .positive("0より大きい値を入力してください")
  .max(1000, "1,000 kg 以下で入力してください");

export function saveWeight(sync: EntrySync, db: Firestore, uid: string, day: string, kg: number) {
  if (day > localDay() || !kgSchema.safeParse(kg).success) return false;
  const ref = doc(db, "users", uid, "weights", day);
  return sync.save("weight_" + day, () => setDoc(ref, { kg }), true);
}
