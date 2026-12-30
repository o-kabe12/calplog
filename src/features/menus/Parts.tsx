import { useState } from "react";
import { ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "../../components/ui/controls";
import { sumRows } from "../foods/calculate";
import { resize, type Item } from "../library/model";
import { validEntry } from "../home/useToday";
import type { SavedEntry } from "../records/entries";

export function summary(items: Item[]) {
  const totals = sumRows(items);
  return totals.calories + " kcal　/　タンパク質 " + totals.protein.toFixed(1) + " g";
}
export function Totals({ items }: { items: Item[] }) {
  const totals = sumRows(items);
  return (
    <div className="grid grid-cols-2 py-4 gap-4 border-t border-[var(--rule)]">
      <div>
        <p className="cp-muted">カロリー</p>
        <strong className="text-3xl">{totals.calories}</strong> kcal
      </div>
      <div>
        <p className="cp-muted">タンパク質</p>
        <strong className="text-3xl">{totals.protein.toFixed(1)}</strong> g
      </div>
    </div>
  );
}
export function Items({ items, select }: { items: Item[]; select: (index: number) => void }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>
          <button className="cp-row menu-item w-full text-left" onClick={() => select(index)}>
            <span className="flex-1">
              <strong>{item.name}</strong>
              <span className="block cp-muted">{summary([item])}</span>
            </span>
            <span>
              {item.quantity} {item.unit}
            </span>
            <ChevronRight size={17} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
export function Adjust({
  item,
  apply,
  once = false,
}: {
  item: Item;
  apply: (next: Item | null) => void;
  once?: boolean;
}) {
  const [value, setValue] = useState(String(item.quantity));
  const step = ["g", "ml"].includes(item.unit) ? 10 : 0.5;
  const next = resize(item, Number(value));
  const ok = validEntry({ ...next, date: "" });
  return (
    <div className="grid grid-cols-1 gap-6 py-4 overflow-auto">
      <div>
        <h2 className="text-xl font-bold mb-2">{item.name}</h2>
        <p className="cp-muted">
          {item.quantity} {item.unit} あたり　{summary([item])}
        </p>
      </div>
      <div>
        <p className="cp-label mb-2">分量（{item.unit}）</p>
        <div className="menu-stepper flex items-center bg-[var(--field)] rounded-2xl h-[68px] px-3 gap-3">
          <Button
            tone="soft"
            aria-label="分量を減らす"
            onClick={() => setValue(String(Math.max(0, Number(value) - step)))}
          >
            <Minus size={18} />
          </Button>
          <input
            className="w-0 min-w-0 flex-1 font-bold text-center text-3xl"
            aria-label={"分量（" + item.unit + "）"}
            type="number"
            inputMode="decimal"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button
            tone="soft"
            aria-label="分量を増やす"
            onClick={() => setValue(String(Number(value) + step))}
          >
            <Plus size={18} />
          </Button>
        </div>
      </div>{" "}
      {ok ? (
        <Totals items={[next]} />
      ) : (
        <p role="alert" className="cp-error">
          分量を確認してください。
        </p>
      )}
      {once && <p className="cp-muted">保存したメニューには反映されません。</p>}
      <Button tone="danger" onClick={() => apply(null)}>
        {once ? "今回の食事から外す" : "メニューから外す"}
      </Button>
      <Button disabled={!ok} onClick={() => apply(next)}>
        {once ? "今回の分量を変更" : "分量を変更"}
      </Button>
    </div>
  );
}
export function Selection({
  rows,
  existing,
  onNext,
  copy = false,
  day,
}: {
  rows: SavedEntry[];
  existing?: SavedEntry[];
  onNext: (items: SavedEntry[]) => void;
  copy?: boolean;
  day: string;
}) {
  const [ids, setIds] = useState(() => new Set(copy ? rows.map((r) => r.id) : []));
  const chosen = rows.filter((r) => ids.has(r.id));
  const all = chosen.length === rows.length;
  const duplicate = (item: SavedEntry) =>
    existing?.some((r) =>
      r.foodId && item.foodId ? r.foodId === item.foodId : r.name.trim() === item.name.trim(),
    );
  if (!rows.length)
    return (
      <p className="cp-muted text-center py-12">
        {copy ? "前日の食事記録はありません。" : "この日の食事記録はありません。"}
      </p>
    );
  return (
    <>
      <div className="flex items-center justify-between">
        <strong>
          {copy
            ? new Date(day + "T12:00:00").toLocaleDateString("ja-JP", {
                month: "long",
                day: "numeric",
                weekday: "short",
              })
            : "食材を選択"}
        </strong>
        <Button tone="text" onClick={() => setIds(new Set(all ? [] : rows.map((r) => r.id)))}>
          {all ? "選択を解除" : "すべて選択"}
        </Button>
      </div>
      <div className="overflow-y-auto min-h-0">
        {rows.map((r) => (
          <label
            key={r.id}
            className={
              copy
                ? "cp-row cursor-pointer"
                : "cp-row cursor-pointer px-3 rounded-lg has-checked:bg-[var(--soft)]"
            }
          >
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-[var(--action)]"
              checked={ids.has(r.id)}
              onChange={() => {
                const next = new Set(ids);
                if (next.has(r.id)) next.delete(r.id);
                else next.add(r.id);
                setIds(next);
              }}
            />
            <span className="flex-1">
              <strong>{r.name}</strong>
              {!copy && <span className="block cp-muted">{summary([r])}</span>}
            </span>
            {duplicate(r) && (
              <span className="text-xs rounded-full py-1 px-2 bg-[var(--soft)] text-[var(--action)]">
                登録済み
              </span>
            )}
            <span className="shrink-0">
              {r.quantity} {r.unit}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-auto pt-4">
        {copy ? (
          rows.some(duplicate) && (
            <p className="cp-muted mb-5">
              「登録済み」の食材も選んだままにすると、今日の記録にもう1件追加されます。
            </p>
          )
        ) : (
          <Totals items={chosen} />
        )}
        <Button disabled={!chosen.length} onClick={() => onNext(chosen)}>
          {chosen.length}
          {copy ? "件を今日にコピー" : "件の食材で次へ"}
        </Button>
      </div>
    </>
  );
}
