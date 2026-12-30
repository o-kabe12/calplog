import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "../../components/ui/controls";
import { useEntries } from "../records/useEntries";
import type { SavedEntry, SaveMeal } from "../records/entries";
import { useMenus } from "./useMenus";
import { type Menu, type MealItem, previousDay } from "./storage";
import { Items, Selection, Adjust, summary } from "./Parts";

export type Groups = { uid: string; add: (items: MealItem[]) => SavedEntry[] | null };
export function MenuList({ uid, select }: { uid: string; select: (menu: Menu) => void }) {
  const state = useMenus(uid);
  return (
    <>
      {!state ? (
        <p role="status">読み込み中…</p>
      ) : state.error ? (
        <p role="alert">メニューを取得できませんでした。</p>
      ) : !state.menus.length ? (
        <p className="cp-muted text-center py-12">保存したメニューはありません。</p>
      ) : (
        <ul className="overflow-y-auto">
          {state.menus.map((menu) => (
            <li key={menu.id} className="cp-row">
              <span className="flex-1">
                <strong>{menu.name}</strong>
                <span className="cp-muted block">
                  {menu.items.length}品 · {summary(menu.items)}
                </span>
              </span>
              <button
                aria-label={menu.name + "を追加"}
                disabled={!menu.items.length}
                onClick={() => select(menu)}
                className="grid place-items-center rounded-full bg-[var(--soft)] text-[var(--action)] size-11"
              >
                <Plus size={20} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Link className="cp-button mt-auto pt-5" href="/mypage/menus">
        マイメニューを管理
      </Link>
    </>
  );
}
export function CopyDay({
  uid,
  day,
  existing,
  submit,
}: {
  uid: string;
  day: string;
  existing: SavedEntry[];
  submit: (items: SavedEntry[]) => void;
}) {
  const prev = previousDay(day);
  const { data, error } = useEntries(uid, prev);
  if (error) return <p role="alert">前日の記録を取得できませんでした。</p>;
  return data ? (
    <Selection key={prev} rows={data} existing={existing} day={prev} copy onNext={submit} />
  ) : (
    <p role="status">読み込み中…</p>
  );
}
export function AdjustGroup({
  initial,
  save,
  back,
  onTitle,
}: {
  initial: SavedEntry[];
  save: SaveMeal;
  back: () => void;
  onTitle: (adjust: boolean) => void;
}) {
  const [items, setItems] = useState(initial);
  const [index, setIndex] = useState<number>();
  const [error, setError] = useState(false);
  function select(i?: number) {
    setIndex(i);
    setError(false);
    onTitle(i !== undefined);
  }
  if (index !== undefined) {
    const row = items[index];
    return (
      <>
        {error && <p role="alert">変更できませんでした。</p>}
        <Adjust
          once
          item={row}
          apply={(value) => {
            const { id, ...entry } = row;
            const next = value
              ? {
                  ...entry,
                  quantity: value.quantity,
                  calories: value.calories,
                  protein: value.protein,
                }
              : entry;
            if (!save(next, id, value ? "edit" : "delete")) {
              setError(true);
              return;
            }
            const rows = value
              ? items.map((r, i) => (i === index ? { ...next, id } : r))
              : items.filter((r) => r.id !== id);
            setItems(rows);
            select();
            if (!rows.length) back();
          }}
        />
        <Button tone="text" onClick={() => select()}>
          キャンセル
        </Button>
      </>
    );
  }
  return (
    <>
      <p className="cp-muted mb-6">保存したメニューの分量は変わりません。</p>
      <div className="overflow-auto">
        <Items items={items} select={select} />
      </div>
      <p className="py-6 font-semibold">{summary(items)}</p>
      <Button tone="text" onClick={back}>
        続けて追加
      </Button>
    </>
  );
}
