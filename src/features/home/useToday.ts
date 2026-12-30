import { useCallback, useEffect, useRef, useState } from "react";
import { localDay, type Entry, type SavedEntry } from "../records/entries";

const key = "calplog:guest";
type Today = { day: string; rows: SavedEntry[]; unavailable?: boolean };

export function validEntry(row: Entry) {
  return (
    (row.foodId === undefined || (typeof row.foodId === "string" && /^\d{5}$/.test(row.foodId))) &&
    (row.standard === undefined ||
      (row.foodId !== undefined &&
        Number.isFinite(row.standard) &&
        row.standard > 0 &&
        row.standard <= 100000)) &&
    typeof row.name === "string" &&
    row.name.trim().length > 0 &&
    row.name.length <= 160 &&
    ["g", "ml", "個", "杯", "食", "パック", "本", "枚"].includes(row.unit) &&
    Number.isFinite(row.quantity) &&
    row.quantity > 0 &&
    row.quantity <= 100000 &&
    Number.isFinite(row.calories) &&
    row.calories >= 0 &&
    row.calories <= 100000 &&
    Number.isFinite(row.protein) &&
    row.protein >= 0 &&
    row.protein <= 10000
  );
}

function restore(member: boolean): Today {
  const day = localDay();
  try {
    for (const old of Object.keys(localStorage))
      if (/^calplog_entries_\d{4}-\d{2}-\d{2}$/.test(old)) localStorage.removeItem(old);
    const raw = localStorage.getItem(key);
    if (raw && !member) {
      const data = JSON.parse(raw);
      if (
        data?.day === day &&
        Array.isArray(data.rows) &&
        data.rows.every(
          (r: SavedEntry) => r?.date === day && typeof r.id === "string" && validEntry(r),
        )
      )
        return { day, rows: data.rows };
    }
    if (raw) localStorage.removeItem(key);
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      return { day, rows: [], unavailable: true };
    }
  }
  return { day, rows: [] };
}

export function useToday() {
  const [today, setToday] = useState<Today>({ day: "", rows: [] });
  const current = useRef(today);
  const publish = useCallback((next: Today) => {
    current.current = next;
    setToday(next);
  }, []);
  const member = useRef(false);
  const reset = useCallback(
    (loggedIn: boolean) => {
      member.current = loggedIn;
      publish(restore(loggedIn));
    },
    [publish],
  );
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      if (current.current.day !== localDay(now)) reset(member.current);
      timer = setTimeout(
        refresh,
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime(),
      );
    }
    function changed(e: StorageEvent) {
      if (!member.current && (e.key === key || e.key === null)) reset(false);
    }
    refresh();
    window.addEventListener("storage", changed);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reset, today.day]);
  function addGuest(
    entry: Entry,
    id: string = crypto.randomUUID(),
    action: "add" | "edit" | "delete" = "add",
  ) {
    if (
      member.current ||
      entry.date !== localDay() ||
      current.current.day !== entry.date ||
      !validEntry(entry)
    )
      return false;
    const rows = current.current.rows;
    const exists = rows.some((row) => row.id === id);
    if (exists === (action === "add")) return false;
    const next = {
      day: entry.date,
      rows:
        action === "delete"
          ? rows.filter((row) => row.id !== id)
          : action === "edit"
            ? rows.map((row) => (row.id === id ? { ...entry, id } : row))
            : [{ ...entry, id }, ...rows],
    };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      publish(next);
    } catch {
      publish({ ...next, unavailable: true });
    }
    return true;
  }
  return { today, reset, addGuest };
}
