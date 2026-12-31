import Decimal from "decimal.js";
import { Nutrient } from "../../components/ui/controls";
import type { CalculationResult } from "../../types";
import { rawTotals, displayTotals } from "../foods/calculate";
import { evaluateDay, labels, metrics, units, type Goals } from "./model";

export function DailyTotals({
  rows,
  goals = {},
  label,
}: {
  rows: CalculationResult[];
  goals?: Partial<Goals>;
  label: string;
}) {
  const raw = rawTotals(rows);
  const display = displayTotals(raw);
  const achieved = evaluateDay(rows.length ? raw : null, goals);
  return (
    <section aria-label={label} aria-live="polite" className="grid grid-cols-2 gap-4">
      {metrics.map((key) => {
        const target = goals[key];
        const digits = key === "protein" ? 1 : 0;
        const diff = target ? new Decimal(target).minus(raw[key]) : null;
        const unit = units[key];
        const gap = diff?.abs().toDecimalPlaces(digits);
        return (
          <div key={key}>
            <Nutrient
              label={labels[key]}
              unit={unit}
              value={display[key].toLocaleString("ja-JP", { minimumFractionDigits: digits })}
              percent={
                target ? new Decimal(raw[key]).times(100).div(target).round().toNumber() : undefined
              }
              difference={
                diff &&
                (diff.isZero()
                  ? "目標どおり"
                  : (diff.isNegative() ? "超過 " : "あと ") +
                    (gap?.isZero()
                      ? digits
                        ? "0.1 g 未満"
                        : "1 kcal 未満"
                      : gap?.toNumber().toLocaleString("ja-JP") + " " + unit))
              }
            />
          </div>
        );
      })}
      {achieved !== null && <span className="sr-only">{achieved ? "目標達成" : "目標未達成"}</span>}
    </section>
  );
}
