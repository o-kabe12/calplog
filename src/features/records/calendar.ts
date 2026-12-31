import { localDay, type SavedEntry } from "./entries";
import { rawTotals } from "../foods/calculate";
import { metricStatus, type Goals } from "../goals/model";

export function shiftDate(day: string, offset: number) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() + offset);
  return localDay(date);
}
export function shiftMonth(month: string, offset: number) {
  const date = new Date(month + "-01T12:00:00");
  date.setMonth(date.getMonth() + offset);
  return localDay(date).slice(0, 7);
}
export function monthDates(month: string) {
  const first = month + "-01";
  const last = shiftDate(shiftMonth(month, 1) + "-01", -1);
  const days = Array.from({ length: Number(last.slice(-2)) }, (_, i) => shiftDate(first, i));
  return { first, last, days, offset: new Date(first + "T12:00:00").getDay() };
}
export function validDay(day: string | null, today: string): day is string {
  return !!day && /^[1-9]\d{3}-\d\d-\d\d$/.test(day) && day <= today && shiftDate(day, 0) === day;
}
export function buildMonth(
  days: string[],
  entries: SavedEntry[],
  start: Goals,
  changes: Map<string, Goals>,
) {
  const grouped = new Map<string, SavedEntry[]>();
  for (const entry of entries) {
    const rows = grouped.get(entry.date) ?? [];
    rows.push(entry);
    grouped.set(entry.date, rows);
  }
  let goals = start;
  return days.map((day) => {
    goals = changes.get(day) ?? goals;
    const rows = grouped.get(day);
    const totals = rows ? rawTotals(rows) : null;
    const status: Record<keyof Goals, ReturnType<typeof metricStatus>> | null = totals
      ? {
          calories: metricStatus("calories", totals.calories, goals.calories),
          protein: metricStatus("protein", totals.protein, goals.protein),
        }
      : null;
    return { day, totals, status, goals };
  });
}
export type MonthDay = ReturnType<typeof buildMonth>[number];
