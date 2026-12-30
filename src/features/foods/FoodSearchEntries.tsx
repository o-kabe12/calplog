"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import type { FoodEntryInput } from "../../types";
import { Field } from "../../components/ui/controls";
import { CloseOverlay, Overlay, Surface } from "../../components/ui/overlay";
import { foodsById, searchFoods, type Food } from "./catalog";
import { portions } from "./portions";
import { convert, displayTotals } from "./calculate";

function composition(food: Food) {
  const format = (value: Food["protein"], unit: string) =>
    value.value === null ? value.note : value.value + unit + (value.note ? "（推定）" : "");
  return format(food.calories, " kcal") + " · タンパク質 " + format(food.protein, " g");
}

function FoodSearch({ select }: { select: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const results = searchFoods(query);
  return (
    <div className="mt-3">
      <Field
        type="search"
        label="食品名・食品番号"
        placeholder="例　ご飯、鶏むね、鮭 焼き"
        icon={<Search aria-hidden size={20} />}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(20);
        }}
      />
      <p role="status" className="cp-muted my-4">
        {!results.length
          ? "該当する食材がありません。名前を短くするか、直接入力をお試しください。"
          : query.trim()
            ? results.length + " 件"
            : "よく使う食材"}
      </p>
      <ul className="max-h-[48dvh] overflow-y-auto px-1">
        {results.slice(0, limit).map((food) => (
          <li key={food.id} className="border-b border-[var(--rule)]">
            <CloseOverlay asChild>
              <button
                type="button"
                className="block w-full text-left py-3"
                onClick={() => select(food.id)}
              >
                <strong className="block">{food.label}</strong>
                <span className="cp-muted block">
                  No. {food.id}　100 g あたり {composition(food)}
                </span>
              </button>
            </CloseOverlay>
          </li>
        ))}
        {results.length > limit && (
          <li>
            <button
              type="button"
              className="w-full text-[var(--action)]"
              onClick={() => setLimit(limit + 20)}
            >
              さらに表示
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

function Preview({ entry }: { entry: FoodEntryInput }) {
  if (!entry.grams && !entry.units) return null;
  let row;
  try {
    row = convert(entry);
  } catch (error) {
    return (
      <p className="cp-error" role="status">
        {error instanceof Error ? error.message : "分量を確認してください。"}
      </p>
    );
  }
  const { grams, calories, protein } = row;
  const value = displayTotals({ calories: calories.toNumber(), protein: protein.toNumber() });
  return (
    <p className="cp-muted mt-2" role="status">
      {grams.toString()} g　{value.calories} kcal · タンパク質 {value.protein} g
    </p>
  );
}

type Props = {
  entries: FoodEntryInput[];
  updateEntry: (index: number, key: keyof FoodEntryInput, value: string) => void;
  removeEntry: (index: number) => void;
  addEntry: () => void;
};
const field = "min-w-0 h-11 rounded-xl px-3 bg-[var(--field)] border border-[var(--secondary)]";
export default function FoodSearchEntries({ entries, updateEntry, removeEntry, addEntry }: Props) {
  return (
    <Surface>
      <section aria-label="食材を検索" className="grid grid-cols-1 gap-3">
        {entries.map((entry, index) => {
          const food = foodsById.get(entry.foodId);
          const portion = portions[entry.foodId];
          const counted = portion && entry.unit === portion.unit;
          const update = (key: keyof FoodEntryInput, value: string) =>
            updateEntry(index, key, value);
          return (
            <div key={index} className="rounded-2xl border border-[var(--rule)] p-4 text-left">
              <div className="flex items-center gap-2">
                <Overlay
                  kind="sheet"
                  title="食材を検索"
                  description="食材名や食品番号から選びます。成分は可食部100gあたりです。"
                  trigger={
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 gap-2 items-center font-semibold text-left text-[var(--action)]"
                      aria-label={"食材を検索　" + (food?.label ?? "未選択")}
                    >
                      <Search size={19} aria-hidden className="shrink-0" />
                      {food?.label ?? "食材を検索"}
                    </button>
                  }
                >
                  <FoodSearch
                    select={(id) => {
                      if (id !== entry.foodId) update("foodId", id);
                    }}
                  />
                </Overlay>
                <button
                  type="button"
                  aria-label={`食材${index + 1}行目を削除`}
                  className="grid place-items-center text-[var(--secondary)]"
                  onClick={() => removeEntry(index)}
                >
                  <X size={18} aria-hidden />
                </button>
              </div>
              {food && <p className="cp-muted mb-3">100 g あたり {composition(food)}</p>}
              <div className="flex gap-2 items-center">
                <input
                  aria-label="分量"
                  className={field + " w-0 flex-1"}
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  placeholder="分量"
                  value={counted ? entry.units : entry.grams}
                  onChange={(e) => update(counted ? "units" : "grams", e.target.value)}
                />
                {portion ? (
                  <select
                    className={field}
                    aria-label="単位"
                    value={entry.unit ?? "g"}
                    onChange={(e) => update("unit", e.target.value)}
                  >
                    <option value="g">g</option>
                    <option value={portion.unit}>{portion.unit}</option>
                  </select>
                ) : (
                  <span className="px-3">g</span>
                )}
              </div>
              {counted && (
                <label className="flex gap-2 items-center mt-2 text-sm">
                  1{portion.unit}あたり
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    className={field + " flex-1 w-0"}
                    value={entry.standard ?? portion.grams}
                    onChange={(e) => update("standard", e.target.value)}
                  />
                  g
                </label>
              )}
              <Preview entry={entry} />
            </div>
          );
        })}
        <button
          type="button"
          className="rounded-full bg-[var(--soft)] text-[var(--action)] font-semibold py-3"
          onClick={addEntry}
        >
          ＋ 食材を追加
        </button>
        <p className="cp-muted text-xs leading-relaxed">
          出典　文部科学省「
          <a
            className="underline"
            href="https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html"
            target="_blank"
            rel="noreferrer"
          >
            日本食品標準成分表（八訂）増補2023年
          </a>
          」第2章。CalPlogが食品名・別名を整理し、可食部100gの値から換算。杯・個・パックの重量は変更できる目安です。
        </p>
      </section>
    </Surface>
  );
}
