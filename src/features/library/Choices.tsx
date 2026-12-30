import { useState } from "react";
import { Plus } from "lucide-react";
import { Button, Field, FavoriteButton } from "../../components/ui/controls";
import { current, detail, resize, type Choice, type Library, type Item } from "./model";
import { displayTotals } from "../foods/calculate";
import { validEntry } from "../home/useToday";
import type { Entry } from "../records/entries";

export function Choices({
  library,
  history,
  select,
  quick,
  weights,
}: {
  library: Library;
  history: boolean;
  select: (c: Choice) => void;
  quick: (c: Choice) => void;
  weights?: Record<string, number>;
}) {
  const list = history
    ? library.history
    : Object.entries(library.favorites).map(([id, item]) => ({ id, item }));
  if (!list.length)
    return (
      <p className="cp-muted text-center my-14">
        {history ? "まだ履歴がありません" : "お気に入りはまだありません"}
      </p>
    );
  return (
    <ul className="overflow-y-auto library-items">
      {list.map((choice) => {
        const { id } = choice;
        let item;
        try {
          item = current(choice, weights, library.products);
        } catch {
          return (
            <li key={id} className="cp-muted py-4">
              {choice.item.name}の分量を確認してください
            </li>
          );
        }
        const grams =
          item.standard && item.unit !== "g"
            ? "（" + Number((item.standard * item.quantity).toFixed(5)) + " g）"
            : "";
        const text = history ? item.quantity + " " + item.unit + grams : detail(item) + grams;
        return (
          <li key={id} className="cp-row">
            <button className="min-w-0 flex-1 text-left" onClick={() => select({ id, item })}>
              <strong className="block font-semibold">{item.name}</strong>
              <span className="cp-muted text-[13px]">{text}</span>
            </button>
            <FavoriteButton
              name={item.name}
              selected={!!library.favorites[id]}
              onChange={() => library.toggle({ id, item })}
            />
            <button
              aria-label={item.name + "を追加"}
              className="grid place-items-center text-[var(--action)] rounded-full bg-[var(--soft)] size-11 shrink-0"
              onClick={(e) => {
                if (e.detail <= 1) quick({ id, item });
              }}
            >
              <Plus size={22} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
export function ProductAmount({
  item,
  basis,
  save,
  day,
}: {
  item: Item;
  basis: Item;
  save: (row: Entry) => boolean;
  day: string;
}) {
  const [value, setValue] = useState(String(item.quantity));
  const row = { ...resize(basis, Number(value)), date: day };
  const result = validEntry(row) ? displayTotals(row) : null;
  return (
    <div className="grid gap-6 py-3 overflow-y-auto">
      <div>
        <h3 className="font-bold text-xl mb-2">{basis.name}</h3>
        <p className="cp-muted">
          {basis.quantity}
          {basis.unit}あたり　{basis.calories} kcal ・ タンパク質 {basis.protein} g
        </p>
      </div>
      <Field
        label="今回の分量"
        type="number"
        step="any"
        inputMode="decimal"
        unit={item.unit}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {result ? (
        <div className="grid grid-cols-2">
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
        <p role="alert" className="cp-error">
          分量を確認してください。
        </p>
      )}
      <Button disabled={!result} onClick={() => save(row)}>
        追加する
      </Button>
    </div>
  );
}
