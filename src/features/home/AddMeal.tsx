import { useState } from "react";
import { Button, Field } from "../../components/ui/controls";
import { EntryTabs } from "../../components/ui/overlay";
import FoodSearchEntry from "../foods/FoodSearchEntries";
import { foodsById } from "../foods/catalog";
import { portions } from "../foods/portions";
import { convert, total } from "../foods/calculate";
import type { Entry } from "../records/entries";
import type { FoodEntryInput } from "../../types";
import { validEntry } from "./useToday";

const initial = { foodId: "01088", grams: "", units: "" };
const empty = { name: "", calories: "", protein: "" };
export function AddMeal({ day, add }: { day: string; add: (entry: Entry) => boolean }) {
  const [food, setFood] = useState<FoodEntryInput>(initial);
  const [manual, setManual] = useState(empty);
  const [message, setMessage] = useState("");
  function submit(direct: boolean) {
    try {
      let row: Entry;
      if (direct) {
        if (!manual.name.trim() || !manual.calories || !manual.protein)
          throw new Error("食材名と栄養値を入力してください。");
        row = {
          date: day,
          name: manual.name.trim(),
          quantity: 1,
          unit: "食",
          ...total([], [manual]),
        };
      } else {
        const values = convert(food);
        const unit = food.unit === "g" || !food.unit ? "g" : portions[food.foodId]?.unit;
        if (!unit) throw new Error("単位を選択してください。");
        row = {
          date: day,
          name: foodsById.get(food.foodId)!.label,
          quantity: Number(unit === "g" ? food.grams : food.units),
          unit,
          calories: values.calories.toNumber(),
          protein: values.protein.toNumber(),
        };
      }
      if (!validEntry(row)) throw new Error("食材名・分量・栄養値を確認してください。");
      if (!add(row))
        throw new Error("追加できませんでした。今日の日付と同期状態を確認してください。");
      setMessage(row.name + "を追加しました");
      if (direct) setManual(empty);
      else setFood({ ...food, units: "", grams: "" });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "入力を確認してください。");
    }
  }
  return (
    <>
      <EntryTabs
        search={
          <>
            <FoodSearchEntry
              entry={food}
              change={(next) => {
                setMessage("");
                setFood(next);
              }}
            />
            <Button className="mt-4 w-full" onClick={() => submit(false)}>
              追加する
            </Button>
          </>
        }
        direct={
          <div className="grid gap-4">
            {(
              [
                ["name", "食材名"],
                ["calories", "カロリー"],
                ["protein", "タンパク質"],
              ] as const
            ).map(([key, label]) => (
              <Field
                key={key}
                label={label}
                type={key === "name" ? "text" : "number"}
                unit={key === "name" ? undefined : key === "calories" ? "kcal" : "g"}
                placeholder={label}
                step="any"
                value={manual[key]}
                onChange={(e) => {
                  setMessage("");
                  setManual({ ...manual, [key]: e.target.value });
                }}
              />
            ))}
            <Button className="w-full" onClick={() => submit(true)}>
              追加する
            </Button>
          </div>
        }
      />
      <p role="status" className="mt-2 text-center">
        {message}
      </p>
    </>
  );
}
