"use client";
import { useEffect, useState } from "react";
import { getClientDb } from "../../lib/firebase";
import { subscribeEntries, type SavedEntry } from "./entries";

type Result = { uid: string; day: string | null; data: SavedEntry[]; error: boolean };
export function useEntries(uid: string, day: string | null) {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    let active = true;
    function publish(data: SavedEntry[], error = false) {
      if (active) setResult({ uid, day, data, error });
    }
    const stop = subscribeEntries(
      getClientDb(),
      uid,
      day,
      (rows) => publish(rows),
      () => publish([], true),
    );
    return () => {
      active = false;
      stop();
    };
  }, [uid, day]);
  // Never show a previous account or date during the first render of a new query.
  const current = result?.uid === uid && result.day === day ? result : undefined;
  return { data: current?.data, error: current?.error, isLoading: !current };
}
