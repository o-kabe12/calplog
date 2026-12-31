import { expect, it } from "vitest";
import {
  monthDates,
  shiftMonth,
  shiftDate,
  validDay,
  buildMonth,
} from "../src/features/records/calendar";
import { emptyGoals } from "../src/features/goals/model";

it("うるう日・年境界・6週の月をローカル日付で扱う", () => {
  expect(monthDates("2024-02").days).toHaveLength(29);
  expect(monthDates("2025-02").days).toHaveLength(28);
  expect(monthDates("2024-03").offset).toBe(5);
  expect(shiftDate("2024-03-01", -1)).toBe("2024-02-29");
  expect(shiftMonth("2024-12", 1)).toBe("2025-01");
  expect(shiftMonth("2025-01", -1)).toBe("2024-12");
  for (const d of ["2025-02-29", "2024-13-03", "2025-04-31", "2026-01-01", "2024-2-1"])
    expect(validDay(d, "2025-12-31")).toBe(false);
});
it("月初の目標を引き継ぎ、変更・解除と未記録の日を区別する", () => {
  const { days } = monthDates("2024-03");
  const entry = { name: "朝食", unit: "食" as const, quantity: 1, calories: 110, protein: 9.999 };
  const data = buildMonth(
    days,
    days
      .slice(0, 5)
      .map((date, i) => ({ ...entry, id: date, date, calories: i === 1 ? 110.01 : 110 })),
    { calories: 100, protein: 10 },
    new Map([
      [days[2], { calories: null, protein: 9 }],
      [days[3], { calories: 200, protein: null }],
      [days[4], emptyGoals],
    ]),
  );
  expect(data.slice(0, 6).map((d) => d.status)).toEqual([
    { calories: "達成", protein: "不足" },
    { calories: "範囲超過", protein: "不足" },
    { calories: "目標なし", protein: "達成" },
    { calories: "不足", protein: "目標なし" },
    { calories: "目標なし", protein: "目標なし" },
    null,
  ]);
});
