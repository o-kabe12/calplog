import Decimal from "decimal.js";
import type { CalculationResult, FoodEntryInput, FreeEntry } from "../../types";
import { foodsById } from "./catalog";
import { portions } from "./portions";

function number(text: string, allowZero = false) {
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) throw new Error("数値を確認してください。");
  const value = new Decimal(text);
  if (value.gt(100000) || (!allowZero && value.isZero()))
    throw new Error("分量は0より大きく、100,000以下にしてください。");
  return value;
}

export function convert(entry: FoodEntryInput) {
  const food = foodsById.get(entry.foodId);
  if (!food) throw new Error("食材を選び直してください。");
  const portion = portions[entry.foodId];
  const count = entry.unit && entry.unit !== "g";
  if (count && entry.unit !== portion?.unit) throw new Error("単位を確認してください。");
  const grams =
    count && portion
      ? number(entry.units).times(number(entry.standard ?? String(portion.grams)))
      : number(entry.grams);
  if (grams.gt(100000)) throw new Error("換算後の重量は100,000g以下にしてください。");
  if (food.calories.value === null || food.protein.value === null)
    throw new Error("成分値が微量または未測定です。直接入力をご利用ください。");
  return {
    grams,
    calories: grams.times(food.calories.value).div(100),
    protein: grams.times(food.protein.value).div(100),
  };
}

export function total(entries: FoodEntryInput[], manual: FreeEntry[]): CalculationResult {
  let calories = new Decimal(0),
    protein = new Decimal(0);
  for (const entry of entries) {
    if (!entry.grams && !entry.units) continue;
    const row = convert(entry);
    calories = calories.plus(row.calories);
    protein = protein.plus(row.protein);
  }
  for (const row of manual) {
    if (!row.name.trim() || !row.calories || !row.protein) continue;
    calories = calories.plus(number(row.calories, true));
    protein = protein.plus(number(row.protein, true));
  }
  return { calories: calories.toNumber(), protein: protein.toNumber() };
}

export function displayTotals(result: CalculationResult) {
  return {
    calories: new Decimal(result.calories).toDecimalPlaces(0).toNumber(),
    protein: new Decimal(result.protein).toDecimalPlaces(1).toNumber(),
  };
}

export function rawTotals(rows: CalculationResult[]) {
  const sum = (key: "calories" | "protein") =>
    rows.reduce((n, row) => n.plus(row[key]), new Decimal(0)).toNumber();
  return { calories: sum("calories"), protein: sum("protein") };
}

export function sumRows(rows: CalculationResult[]) {
  return displayTotals(rawTotals(rows));
}
