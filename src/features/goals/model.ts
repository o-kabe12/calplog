import Decimal from "decimal.js";
import { z } from "zod";
import type { CalculationResult } from "../../types";

const target = (max: number) =>
  z
    .number({ error: "数値を入力してください" })
    .positive("0より大きい値を入力してください")
    .max(max, max.toLocaleString("ja-JP") + "以下で入力してください")
    .nullable();
export const goalSchema = z.object({ calories: target(100000), protein: target(10000) });
export type Goals = z.infer<typeof goalSchema>;
export const emptyGoals: Goals = { calories: null, protein: null };
export const metrics = ["calories", "protein"] as const;
export const labels = { calories: "カロリー", protein: "タンパク質" };
export const units = { calories: "kcal", protein: "g" } as const;

export function metricStatus(key: keyof Goals, value: number, target?: number | null) {
  if (!target) return "目標なし";
  if (key === "protein") return value >= target ? "達成" : "不足";
  const kcal = new Decimal(value);
  if (kcal.lt(new Decimal(target).times("0.9"))) return "不足";
  return kcal.gt(new Decimal(target).times("1.1")) ? "範囲超過" : "達成";
}

// A null result is excluded from both the numerator and denominator.
export function evaluateDay(totals: CalculationResult | null, goals: Partial<Goals>) {
  if (!totals || (!goals.calories && !goals.protein)) return null;
  return metrics.every(
    (key) => !goals[key] || metricStatus(key, totals[key], goals[key]) === "達成",
  );
}
export function countGoalDays(days: { totals: CalculationResult | null; goals: Partial<Goals> }[]) {
  let eligible = 0,
    achieved = 0;
  for (const { totals, goals } of days) {
    const result = evaluateDay(totals, goals);
    if (result !== null) eligible++;
    if (result) achieved++;
  }
  return { eligible, achieved };
}
