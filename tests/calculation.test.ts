import { beforeEach, expect, it } from "vitest";
import { useFoodCalculatorStore as store } from "../src/lib/foodCalculatorStore";

beforeEach(() => store.getState().resetEntries());

it("白米150gと卵1個と自由入力を合算してから丸める", () => {
  const { updateEntry, addEntry, updateFreeEntry, calculate } = store.getState();
  updateEntry(0, "foodId", "01088");
  updateEntry(0, "grams", "150");
  addEntry();
  updateEntry(1, "foodId", "12004");
  updateEntry(1, "unit", "個");
  updateEntry(1, "units", "1");
  updateFreeEntry(0, "name", "テスト食材");
  updateFreeEntry(0, "calories", "120");
  updateFreeEntry(0, "protein", "8.5");
  calculate();
  expect(store.getState().result).toEqual({ calories: 425, protein: 18.35 });
});

it("未入力の行や削除済みの食材を集計しない", () => {
  const { updateEntry, removeEntry, updateFreeEntry, calculate } = store.getState();
  updateEntry(0, "grams", "100");
  updateFreeEntry(0, "calories", "100");
  calculate();
  expect(store.getState().result).toEqual({ calories: 156, protein: 2.5 });
  removeEntry(0);
  calculate();
  expect(store.getState().result).toEqual({ calories: 0, protein: 0 });
});
