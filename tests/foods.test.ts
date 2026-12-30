import { expect, it } from "vitest";
import { searchFoods, readValue, foodsById } from "../src/features/foods/catalog";
import { convert, total, displayTotals } from "../src/features/foods/calculate";
import { portions } from "../src/features/foods/portions";

const rice = { foodId: "01088", grams: "150", units: "" };
it("食品番号、調理状態、表記ゆれを区別して検索する", () => {
  expect(foodsById.size).toBe(2538);
  for (const [query, id] of [
    ["ごはん", "01088"],
    ["０１０８８", "01088"],
    ["鶏胸肉 皮なし 焼き", "11288"],
    ["鮭", "10134"],
    ["ﾌﾞﾛｯｺﾘｰ", "06263"],
    ["林檎", "07148"],
    ["醤油", "17007"],
    ["ゆで卵", "12005"],
  ]) {
    expect(searchFoods(query)[0]?.id, query).toBe(id);
  }
  expect(searchFoods("鶏むね 焼き")[0].preparation).toBe("焼き");
  expect(searchFoods("未収載の食材XYZ")).toEqual([]);
  for (const key of Object.keys(portions)) expect(foodsById.has(key)).toBe(true);
});
it("ゼロ・推定・微量・未測定を区別し、未知の値をゼロとして集計しない", () => {
  expect(foodsById.get("17012")?.protein.value).toBe(0);
  expect(readValue("(0)")).toEqual({ value: 0, note: "推定" });
  expect(readValue("(Tr)").value).toBeNull();
  expect(readValue(null).value).toBeNull();
  expect(readValue("Tr").note).toBe("微量");
  for (const foodId of ["09059", "02061", "99999"])
    expect(() => total([{ ...rice, foodId }], [])).toThrow();
});
it("白米の実測重量、標準の杯、変更した杯の重量を換算する", () => {
  expect(total([rice], [])).toEqual({ calories: 234, protein: 3.75 });
  expect(total([{ ...rice, grams: "180" }], [])).toEqual({ calories: 280.8, protein: 4.5 });
  const bowls = { ...rice, grams: "", unit: "杯", units: "1.5" };
  expect(convert(bowls).grams.toNumber()).toBe(225);
  expect(total([bowls], [])).toEqual({ calories: 351, protein: 5.625 });
  expect(convert({ ...bowls, standard: "180" }).grams.toNumber()).toBe(270);
  expect(convert({ ...bowls, foodId: "04046", unit: "パック", units: "1" }).grams.toNumber()).toBe(
    45,
  );
});
it("丸めは行ごとにせず表示時にだけ行う", () => {
  expect(displayTotals(total([rice, rice], []))).toEqual({ calories: 468, protein: 7.5 });
  expect(displayTotals({ calories: 425, protein: 18.35 })).toEqual({
    calories: 425,
    protein: 18.4,
  });
});
it("不正な分量と単位を拒否する", () => {
  for (const grams of ["0", "-1", "1g", "NaN", "Infinity", "1e6", "100001", " "])
    expect(() => convert({ ...rice, grams })).toThrow();
  expect(() => convert({ ...rice, unit: "個", units: "1" })).toThrow();
  expect(() => convert({ ...rice, unit: "杯", units: "1", standard: "0" })).toThrow();
});
