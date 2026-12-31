import { useEffect, useState } from "react";
import { subscribeLatest } from "../records/latest";
import { getClientDb } from "../../lib/firebase";
import { type Weight } from "./weight";

export function useWeight(uid: string, day: string) {
  const [result, set] = useState<{ uid: string; day: string; weight?: Weight; error?: boolean }>();
  useEffect(
    () =>
      subscribeLatest(
        getClientDb(),
        uid,
        "weights",
        day,
        (row) => {
          set({ uid, day, weight: row ? { date: row.id, kg: row.data().kg } : undefined });
        },
        () => set({ uid, day, error: true }),
      ),
    [uid, day],
  );
  return result?.uid === uid && result.day === day ? result : undefined;
}
