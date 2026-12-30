import { expect, it } from "vitest";
import { sumRows, total } from "../src/features/foods/calculate";
it("白米150gと卵1個と直接入力を明細から合算し最後に丸める", () => {
  const rows = [
    total([{ foodId: "01088", grams: "150", units: "" }], []),
    total([{ foodId: "12004", grams: "", units: "1", unit: "個" }], []),
    { calories: 120, protein: 8.5 },
  ];
  expect(sumRows(rows)).toEqual({ calories: 425, protein: 18.4 });
  expect(sumRows(rows.slice(0, 1))).toEqual({ calories: 234, protein: 3.8 });
  expect(sumRows([])).toEqual({ calories: 0, protein: 0 });
});
