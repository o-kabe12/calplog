import Decimal from "decimal.js";
import { monthDates, shiftDate, shiftMonth, type MonthDay } from "./calendar";
import type { Goals } from "../goals/model";
import type { Weight } from "../profile/weight";

export const periods = ["1週間", "1か月", "3か月", "半年", "1年"] as const;
export type Period = (typeof periods)[number];
export type Metric = keyof Goals | "weight";

export function rangeDays(today: string, period: Period) {
  let first = shiftDate(today, -6);
  if (period !== "1週間") {
    const month = shiftMonth(
      today.slice(0, 7),
      -{ "1か月": 1, "3か月": 3, 半年: 6, "1年": 12 }[period],
    );
    const previous = month + today.slice(7);
    const { last } = monthDates(month);
    first = shiftDate(previous > last ? last : previous, 1);
  }
  const days = [];
  for (let day = first; day <= today; day = shiftDate(day, 1)) days.push(day);
  return days;
}

function sum(values: number[]) {
  return values.reduce((s, v) => s.plus(v), new Decimal(0));
}
function mean(values: number[]) {
  return values.length ? sum(values).div(values.length).toNumber() : null;
}
export type Point = {
  first: string;
  last: string;
  value: number | null;
  goal: number | null;
  source?: string;
  status?: string;
  count: number;
  eligible: number;
  achieved: number;
  days: number;
};

export function nutritionSeries(rows: MonthDay[], metric: keyof Goals, period: Period) {
  const groups: MonthDay[][] = [];
  for (const row of rows) {
    const split =
      period === "半年"
        ? new Date(row.day + "T12:00:00").getDay() === 1
        : period === "1年"
          ? row.day.endsWith("-01")
          : true;
    if (!groups.length || split) groups.push([]);
    groups[groups.length - 1].push(row);
  }
  function summarize(group: MonthDay[]): Point {
    const logged = group.filter((r) => r.totals);
    const eligible = logged.filter((r) => r.goals[metric]);
    return {
      first: group[0].day,
      last: group[group.length - 1].day,
      value: mean(logged.map((r) => r.totals![metric])),
      goal: mean(group.flatMap((r) => r.goals[metric] ?? [])),
      count: logged.length,
      days: group.length,
      eligible: eligible.length,
      achieved: eligible.filter((r) => r.status?.[metric] === "達成").length,
      status: group[0].status?.[metric],
    };
  }
  // Compare only paired days, independently of the chart's grouping.
  const paired = rows.filter((r) => r.totals && r.goals[metric]);
  const target = sum(paired.map((r) => r.goals[metric]!));
  const intake = sum(paired.map((r) => r.totals![metric]));
  return {
    points: groups.map(summarize),
    ...summarize(rows),
    ratio: target.gt(0) ? intake.times(100).div(target).toNumber() : null,
    difference: paired.length ? intake.minus(target).div(paired.length).toNumber() : null,
    initial: null,
  };
}

export function weightSeries(
  days: string[],
  start: Weight | undefined,
  measurements: Map<string, number>,
) {
  let current = start;
  const actual: number[] = [];
  const points: Point[] = days.map((day) => {
    const kg = measurements.get(day);
    if (kg !== undefined) current = { date: day, kg };
    if (current?.date === day) actual.push(current.kg);
    return {
      first: day,
      last: day,
      value: current?.kg ?? null,
      source: current?.date,
      goal: null,
      count: Number(current?.date === day),
      eligible: 0,
      achieved: 0,
      days: 1,
    };
  });
  return {
    points,
    value: mean(actual),
    initial: actual[0] ?? null,
    count: actual.length,
    difference:
      actual.length >= 2
        ? new Decimal(actual[actual.length - 1]).minus(actual[0]).toNumber()
        : null,
    ratio: null,
    eligible: 0,
    achieved: 0,
  };
}
export type Series = ReturnType<typeof weightSeries> | ReturnType<typeof nutritionSeries>;
