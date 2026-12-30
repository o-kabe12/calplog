import Decimal from "decimal.js";
import { foodsById } from "../foods/catalog";
import { portions } from "../foods/portions";
import { convert, displayTotals } from "../foods/calculate";
import type { Entry } from "../records/entries";

export type Product = Pick<Entry, "name" | "calories" | "protein"> & {
  basis: "1個" | "1食" | "100g" | "100ml";
};
export type Item = Pick<Entry, "name" | "calories" | "protein" | "quantity" | "unit">;
export type Choice = { id: string; item: Item };
export type Registration = { id: string; product?: Product; favorite?: boolean };
export type Library = {
  products: Record<string, Product>;
  favorites: Record<string, Item>;
  history: Choice[];
  error: boolean;
  toggle: (choice: Choice) => boolean;
  store: (id: string, product: Product | null, favorite: boolean) => boolean;
};
export function portionKey(id: string) {
  const unit = portions[id]?.unit;
  return id + "_" + (unit === "杯" ? "cup" : unit === "個" ? "piece" : "pack");
}
export function productItem(p: Product): Item {
  const units = { "1個": "個", "1食": "食", "100ml": "ml", "100g": "g" } as const;
  return {
    name: p.name,
    unit: units[p.basis],
    quantity: p.basis.startsWith("100") ? 100 : 1,
    calories: p.calories,
    protein: p.protein,
  };
}
export function snapshot({ name, quantity, unit, calories, protein }: Item): Item {
  return { name, quantity, unit, calories, protein };
}
export function resize(item: Item, quantity: number): Item {
  const factor = new Decimal(quantity).div(item.quantity);
  return {
    ...item,
    quantity,
    calories: factor.times(item.calories).toNumber(),
    protein: factor.times(item.protein).toNumber(),
  };
}
export function catalogId(id: string) {
  return "food_" + id;
}
export function foodOf(id: string) {
  return id.startsWith("food_") ? foodsById.get(id.slice(5)) : undefined;
}
export function current(
  choice: Choice,
  weights: Record<string, number> = {},
  products: Library["products"] = {},
): Item & Pick<Entry, "foodId" | "standard"> {
  const { id, item } = choice;
  const food = foodOf(id);
  if (!food) {
    const product = products[id];
    if (!product) return item;
    const basis = productItem(product);
    return basis.unit === item.unit ? resize(basis, item.quantity) : basis;
  }
  const portion = portions[food.id];
  const standard = weights[portionKey(food.id)] ?? portion?.grams;
  const unit = item.unit === portion?.unit ? item.unit : "g";
  const amount = String(item.quantity);
  const result = convert({
    foodId: food.id,
    grams: amount,
    units: amount,
    unit,
    standard: standard ? String(standard) : undefined,
  });
  return {
    name: food.label,
    foodId: food.id,
    quantity: item.quantity,
    unit,
    ...(standard ? { standard } : {}),
    calories: result.calories.toNumber(),
    protein: result.protein.toNumber(),
  };
}
export function detail(item: Item) {
  const v = displayTotals(item);
  return (
    item.quantity + item.unit + "  ·  " + v.calories + " kcal  /  タンパク質 " + v.protein + " g"
  );
}
export function matches(name: string, query: string) {
  const normalize = (v: string) =>
    v
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
      .replace(/\s/g, "");
  return normalize(name).includes(normalize(query));
}
