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

// A null result is excluded from both the numerator and denominator.
export function evaluateDay(totals: CalculationResult | null, goals: Partial<Goals>) {
  const { calories, protein } = goals;
  if (!totals || (!calories && !protein)) return null;
  const kcal = new Decimal(totals.calories);
  const energyOK =
    !calories ||
    (kcal.gte(new Decimal(calories).times("0.9")) && kcal.lte(new Decimal(calories).times("1.1")));
  return energyOK && (!protein || totals.protein >= protein);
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
