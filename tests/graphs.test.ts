import { expect, it } from "vitest";
import { buildMonth } from "../src/features/records/calendar";
import { nutritionSeries, rangeDays, weightSeries } from "../src/features/records/graphData";
import { emptyGoals } from "../src/features/goals/model";

it("今日を含み、月末は前月の末日まで戻して翌日から開始する", () => {
  expect(rangeDays("2024-03-31", "1か月")).toHaveLength(31);
  expect(rangeDays("2024-02-29", "1年")[0]).toBe("2023-03-01");
  expect(rangeDays("2026-01-02", "1週間")[0]).toBe("2025-12-27");
  expect(rangeDays("2026-01-02", "3か月")[0]).toBe("2025-10-03");
});
it("月曜で週を分け、平均は週数でなく記録日数、目標比は目標のある日の合計で算出", () => {
  const days = rangeDays("2026-01-01", "1週間");
  const rows = buildMonth(
    days,
    [0, 0, 1, 2, 6].map((i, id) => ({
      date: days[i],
      id: String(id),
      name: "食事",
      unit: "食" as const,
      quantity: 1,
      calories: i === 6 ? 400 : 100,
      protein: 0,
    })),
    { calories: 200, protein: null },
    new Map([
      [days[1], emptyGoals],
      [days[6], { calories: 300, protein: 90 }],
    ]),
  );
  const series = nutritionSeries(rows, "calories", "半年");
  expect(series.points).toMatchObject([
    { first: "2025-12-26", last: "2025-12-28", count: 3, eligible: 1, achieved: 1 },
    { first: "2025-12-29", last: "2026-01-01", count: 1, value: 400 },
  ]);
  expect(series).toMatchObject({
    count: 4,
    value: 200,
    ratio: 120,
    difference: 50,
    eligible: 2,
    achieved: 1,
  });
  expect(nutritionSeries(rows, "protein", "1年")).toMatchObject({
    ratio: 0,
    eligible: 1,
    points: [
      { days: 6, value: 0 },
      { days: 1, value: 0 },
    ],
  });
});
it("空の期間と目標のない日は比率や差を表示しない", () => {
  const days = rangeDays("2026-12-19", "1年");
  const rows = buildMonth(days, [], emptyGoals, new Map());
  const result = nutritionSeries(rows, "calories", "1年");
  expect(result).toMatchObject({ value: null, count: 0, ratio: null, difference: null });
  expect(result.points).toHaveLength(13);
  expect(result.points[0].days).toBe(12);
  expect(result.points[12].days).toBe(19);
});
it("期間前の測定値は引き継ぐが、平均・増減・日数は実測のみ", () => {
  const days = rangeDays("2026-01-02", "1週間");
  const data = weightSeries(
    days,
    { date: "2025-12-01", kg: 69 },
    new Map([
      [days[1], 70],
      [days[5], 70.2],
    ]),
  );
  expect(data).toMatchObject({ value: 70.1, count: 2, difference: 0.2, initial: 70 });
  expect(data.points.map((p) => p.value)).toEqual([69, 70, 70, 70, 70, 70.2, 70.2]);
  expect(data.points[6].source).toBe(days[5]);
  expect(weightSeries(days, undefined, new Map([[days[1], 70]]))).toMatchObject({
    difference: null,
    count: 1,
  });
  expect(weightSeries(days, { date: days[0], kg: 60 }, new Map())).toMatchObject({
    value: 60,
    count: 1,
  });
});
