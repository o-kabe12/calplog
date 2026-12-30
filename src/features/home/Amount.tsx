import { useState } from "react";
import Decimal from "decimal.js";
import { Minus, Plus } from "lucide-react";
import { Button } from "../../components/ui/controls";
import { portions } from "../foods/portions";
import { convert, displayTotals } from "../foods/calculate";
import type { Food } from "../foods/catalog";
import { portionKey } from "../library/model";
import type { Entry, SavedEntry } from "../records/entries";
import { validEntry } from "./useToday";

function Stepper({
  value,
  change,
  options,
  unit,
}: {
  value: string;
  change: (s: string) => void;
  options: number[];
  unit: string;
}) {
  const step = unit === "g" || unit === "ml" ? 10 : 0.5;
  function adjust(n: number) {
    change(String(Math.max(0, (Number(value) || 0) + step * n)));
  }
  return (
    <>
      <div className="flex items-center justify-between gap-4 my-5">
        <Button tone="soft" aria-label="分量を減らす" onClick={() => adjust(-1)}>
          <Minus size={20} />
        </Button>
        <input
          type="number"
          inputMode="decimal"
          aria-label="分量"
          min="0"
          step="any"
          className="text-center font-bold text-4xl min-w-0 w-full"
          value={value}
          onChange={(e) => change(e.target.value)}
        />
        <Button tone="soft" aria-label="分量を増やす" onClick={() => adjust(1)}>
          <Plus size={20} />
        </Button>
      </div>
      <div className="flex gap-2">
        {options.map((n) => (
          <button
            key={n}
            aria-pressed={n === Number(value)}
            className="flex-1 rounded-full bg-[var(--field)] text-sm aria-pressed:text-[var(--action)] aria-pressed:font-bold aria-pressed:ring-1"
            onClick={() => change(String(n))}
          >
            {n} {unit}
          </button>
        ))}
      </div>
    </>
  );
}
type Props = {
  day: string;
  food?: Food;
  original?: SavedEntry;
  initial?: Entry;
  weights?: Record<string, number>;
  remember?: (key: string, n: number) => boolean;
  save: (entry: Entry) => boolean;
  remove: () => void;
};
export function Amount({ day, food, original, initial, weights, remember, save, remove }: Props) {
  const portion = food && portions[food.id];
  const key = food ? portionKey(food.id) : "";
  const [standard, setStandard] = useState(
    original?.standard ?? weights?.[key] ?? portion?.grams ?? 100,
  );
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(standard));
  const [unit, setUnit] = useState<Entry["unit"]>(
    original?.unit ?? initial?.unit ?? portion?.unit ?? "g",
  );
  const [value, setValue] = useState(
    String(original?.quantity ?? initial?.quantity ?? (portion ? 1 : 100)),
  );
  const name = original?.name ?? food?.label;
  const quantity = Number(value);
  let row: Entry | undefined;
  let message = "分量を確認してください。";
  try {
    if (food) {
      const v = convert({
        foodId: food.id,
        grams: value,
        units: value,
        unit,
        standard: String(standard),
      });
      row = {
        date: day,
        name: food.label,
        unit,
        quantity,
        foodId: food.id,
        ...(portion ? { standard } : {}),
        calories: v.calories.toNumber(),
        protein: v.protein.toNumber(),
      };
    } else if (original) {
      const factor = new Decimal(quantity).div(original.quantity);
      row = {
        date: day,
        name: original.name,
        quantity,
        unit,
        calories: factor.times(original.calories).toNumber(),
        protein: factor.times(original.protein).toNumber(),
      };
    }
  } catch (e) {
    if (e instanceof Error) message = e.message;
  }
  const result = row && validEntry(row) ? displayTotals(row) : null;
  if (editing && portion)
    return (
      <div className="grid gap-4">
        <h3 className="text-xl font-bold">1{portion.unit}の重さ</h3>
        <strong>{name}</strong>
        <Stepper
          unit="g"
          value={draft}
          change={setDraft}
          options={portion.unit === "杯" ? [120, 150, 180, 200] : [30, 40, 50, 60]}
        />
        <p className="cp-muted">
          {remember
            ? "次回からもこの重さを使います。今回だけ変える場合は、分量の単位を「g」に切り替えてください。"
            : "今回の食事だけに適用します。"}
        </p>
        <Button
          disabled={!(Number(draft) > 0 && Number(draft) <= 100000)}
          onClick={() => {
            if (remember && !remember(key, Number(draft))) return;
            setStandard(Number(draft));
            setEditing(false);
          }}
        >
          この重さを使う
        </Button>
        <Button tone="text" onClick={() => setEditing(false)}>
          キャンセル
        </Button>
      </div>
    );
  return (
    <div className="overflow-y-auto py-2">
      <h3 className="font-bold text-xl">{name}</h3>
      {food && (
        <p className="cp-muted mt-2">
          100 g あたり　{food.calories.value ?? food.calories.note} kcal ・ タンパク質{" "}
          {food.protein.value ?? food.protein.note} g
        </p>
      )}
      {portion ? (
        <div className="cp-options mt-5">
          {([portion.unit, "g"] as const).map((u) => (
            <button
              key={u}
              data-state={u === unit ? "on" : "off"}
              aria-pressed={u === unit}
              onClick={() => {
                if (u !== unit) {
                  setValue(
                    String(
                      Number((unit === "g" ? quantity / standard : quantity * standard).toFixed(6)),
                    ),
                  );
                  setUnit(u);
                }
              }}
            >
              {u}
            </button>
          ))}
        </div>
      ) : (
        <p className="cp-muted mt-4">分量（{unit}）</p>
      )}
      <Stepper
        value={value}
        change={setValue}
        unit={unit}
        options={unit === "g" || unit === "ml" ? [100, 150, 200, 250] : [0.5, 1, 1.5, 2]}
      />
      {portion && unit !== "g" && (
        <div className="flex justify-between items-center cp-muted mt-2">
          1{unit} ＝ {standard} g
          {!original && (
            <Button
              tone="text"
              onClick={() => {
                setDraft(String(standard));
                setEditing(true);
              }}
            >
              変更
            </Button>
          )}
        </div>
      )}
      <p className="cp-muted py-4 border-b border-[var(--rule)]">
        {original ? "今回の分量だけを変更します" : "今回の分量"}　
        {food
          ? new Decimal(quantity).times(unit === "g" ? 1 : standard).toString() + " g"
          : value + " " + unit}
      </p>
      {result ? (
        <div className="grid grid-cols-2 py-5">
          <div>
            <p className="cp-muted">カロリー</p>
            <strong className="text-2xl">{result.calories} kcal</strong>
          </div>
          <div>
            <p className="cp-muted">タンパク質</p>
            <strong className="text-2xl">{result.protein.toFixed(1)} g</strong>
          </div>
        </div>
      ) : (
        <p className="cp-error my-4" role="alert">
          {message}
        </p>
      )}
      <Button disabled={!result} onClick={() => row && save(row)}>
        {original ? "変更を保存" : "追加する"}
      </Button>
      {original && (
        <Button tone="danger" className="w-full mt-3" onClick={remove}>
          この記録を削除
        </Button>
      )}
    </div>
  );
}
