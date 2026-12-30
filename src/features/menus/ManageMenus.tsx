"use client";
import { useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search, Utensils } from "lucide-react";
import { Button, Field } from "../../components/ui/controls";
import { Surface } from "../../components/ui/overlay";
import { dock } from "../home/Navigation";
import { useEntries } from "../records/useEntries";
import { localDay } from "../records/entries";
import { searchFoods } from "../foods/catalog";
import { portions } from "../foods/portions";
import {
  catalogId,
  current,
  matches,
  productItem,
  snapshot,
  type Library,
  type Item,
} from "../library/model";
import { previousDay, type Menu } from "./storage";
import { Adjust, Items, Selection, summary, Totals } from "./Parts";
import "../home/meal.css";

type Props = {
  uid: string;
  menus?: Menu[];
  library: Library;
  weights: Record<string, number>;
  save: (menu: Menu, remove?: boolean) => boolean;
};
function FromDay({ uid, next }: { uid: string; next: (items: Item[]) => void }) {
  const [day, setDay] = useState(localDay);
  const result = useEntries(uid, day);
  return (
    <>
      <div className="flex justify-between items-center mb-5">
        <button
          className="grid place-items-center"
          aria-label="前の日"
          onClick={() => setDay(previousDay(day))}
        >
          <ChevronLeft size={20} />
        </button>
        <label className="relative flex items-center gap-2 font-bold text-lg h-11 focus-within:ring">
          <CalendarDays size={18} />
          {new Date(day + "T12:00:00").toLocaleDateString("ja-JP", {
            month: "long",
            day: "numeric",
            weekday: "short",
          })}
          <input
            type="date"
            aria-label="日付"
            value={day}
            max={localDay()}
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => {
              if (e.target.value && e.target.value <= localDay()) setDay(e.target.value);
            }}
          />
        </label>
        <button
          className="grid place-items-center"
          aria-label="次の日"
          disabled={day >= localDay()}
          onClick={() => {
            const next = new Date(day + "T12:00:00");
            next.setDate(next.getDate() + 1);
            setDay(localDay(next));
          }}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      {result.error ? (
        <p role="alert">食事記録を取得できませんでした。</p>
      ) : !result.data ? (
        <p role="status">読み込み中…</p>
      ) : (
        <Selection key={day} day={day} rows={result.data} onNext={next} />
      )}
    </>
  );
}
function PickFood({
  library,
  weights,
  next,
}: {
  library: Library;
  weights: Record<string, number>;
  next: (item: Item) => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(25);
  const list = new Map<string, Item>();
  for (const choice of [
    ...library.history,
    ...Object.entries(library.favorites).map(([id, item]) => ({ id, item })),
  ]) {
    try {
      const item = current(choice, weights, library.products);
      if (matches(item.name, query) && !list.has(choice.id)) list.set(choice.id, item);
    } catch {
      continue;
    }
  }
  for (const [id, p] of Object.entries(library.products))
    if (matches(p.name, query) && !list.has(id)) list.set(id, productItem(p));
  for (const f of searchFoods(query)) {
    if (list.size > limit) break;
    const id = catalogId(f.id);
    if (list.has(id) || f.protein.value === null || f.calories.value === null) continue;
    const portion = portions[f.id];
    try {
      list.set(
        id,
        current(
          {
            id,
            item: {
              name: f.label,
              quantity: portion ? 1 : 100,
              unit: portion?.unit ?? "g",
              calories: 0,
              protein: 0,
            },
          },
          weights,
        ),
      );
    } catch {
      continue;
    }
  }
  return (
    <>
      <div className="meal-search">
        <Search size={18} />
        <input
          aria-label="食材・商品名で検索"
          type="search"
          placeholder="食材・商品名で検索"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(25);
          }}
        />
      </div>
      <h2 className="font-semibold mb-3">{query ? "検索結果" : "よく使う食材"}</h2>
      {!list.size && <p className="cp-muted">該当する食材がありません。</p>}
      <ul>
        {[...list].slice(0, limit).map(([id, item]) => (
          <li key={id}>
            <button className="cp-row w-full text-left" onClick={() => next(item)}>
              <span className="flex-1">
                <strong>{item.name}</strong>
                <span className="cp-muted block text-[13px]">
                  {item.quantity} {item.unit} · {summary([item])}
                </span>
              </span>
              <span className="rounded-full bg-[var(--soft)] p-3 text-[var(--action)]">
                <Plus size={18} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {list.size > limit && (
        <Button tone="soft" onClick={() => setLimit(limit + 25)}>
          さらに表示
        </Button>
      )}
    </>
  );
}

const titles = {
  edit: "マイメニューを作成",
  pick: "食材を追加",
  day: "食事記録から選択",
  adjust: "分量を調整",
};
type Step = keyof typeof titles;
function Editor({
  uid,
  library,
  weights,
  save,
  initial,
  fromDay,
  back,
}: Props & { initial?: Menu; fromDay: boolean; back: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [items, setItems] = useState(initial?.items ?? []);
  const [step, setStep] = useState<Step>(fromDay ? "day" : "edit");
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(false);
  function append(rows: Item[]) {
    setItems([...items, ...rows.map(snapshot)]);
    setStep("edit");
  }
  function commit(remove = false) {
    if (
      !save(
        {
          id: initial?.id ?? crypto.randomUUID(),
          name: name.trim(),
          items,
          keys: initial?.keys ?? [],
        },
        remove,
      )
    ) {
      setError(true);
      return;
    }
    back();
  }
  return (
    <div key={step} className={step === "day" ? "flex flex-col h-[calc(100dvh-3rem)]" : ""}>
      <header className="flex items-center justify-between mb-6">
        <button
          className="grid place-items-center"
          aria-label="戻る"
          onClick={() => (step === "edit" ? back() : setStep("edit"))}
        >
          <ChevronLeft />
        </button>
        <h1 className="text-lg font-bold">
          {step === "edit" && initial ? "マイメニューを編集" : titles[step]}
        </h1>
        <span className="w-11" />
      </header>
      {step === "day" ? (
        <FromDay uid={uid} next={append} />
      ) : step === "pick" ? (
        <PickFood library={library} weights={weights} next={(item) => append([item])} />
      ) : step === "adjust" ? (
        <Adjust
          item={items[index]}
          apply={(next) => {
            setItems(
              next
                ? items.map((row, i) => (i === index ? next : row))
                : items.filter((_, i) => i !== index),
            );
            setStep("edit");
          }}
        />
      ) : (
        <div className="pb-48">
          <Field
            label="メニュー名"
            maxLength={160}
            value={name}
            placeholder="例　いつもの朝食"
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex justify-between items-center border-b border-[var(--rule)] mt-6">
            <h2 className="font-bold">食材　{items.length} 件</h2>
            <Button tone="text" onClick={() => setStep("pick")}>
              <Plus size={18} />
              食材を追加
            </Button>
          </div>
          {items.length ? (
            <Items
              items={items}
              select={(i) => {
                setIndex(i);
                setStep("adjust");
              }}
            />
          ) : (
            <div className="text-center py-12">
              <Utensils aria-hidden className="mx-auto mb-4 text-[var(--action)]" />
              <strong>食材を組み合わせましょう</strong>
              <p className="cp-muted mt-2">登録しても今日の食事には追加されません</p>
            </div>
          )}
          <Button className="mt-4 w-full" tone="soft" onClick={() => setStep("day")}>
            <CalendarDays size={19} />
            食事記録から選ぶ
          </Button>
          {initial && (
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <Button className="w-full mt-6" tone="danger">
                  メニューを削除
                </Button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="cp-backdrop" />
                <Dialog.Content className="cp-ui cp-modal text-center">
                  <Dialog.Title className="font-bold text-lg">
                    メニューを削除しますか？
                  </Dialog.Title>
                  <Dialog.Description className="my-5">
                    {initial.name}
                    <br />
                    これまでの食事記録は残ります。
                  </Dialog.Description>
                  <Dialog.Close asChild>
                    <Button tone="soft">キャンセル</Button>
                  </Dialog.Close>
                  <Dialog.Close asChild>
                    <Button tone="danger" onClick={() => commit(true)}>
                      削除する
                    </Button>
                  </Dialog.Close>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          )}
          <footer className={dock}>
            {error && (
              <p className="cp-error" role="alert">
                変更を反映できませんでした。
              </p>
            )}
            <Totals items={items} />
            <Button
              className="mb-3"
              disabled={!name.trim() || !items.length}
              onClick={() => commit()}
            >
              メニューを保存
            </Button>
          </footer>
        </div>
      )}
    </div>
  );
}
export function ManageMenus(props: Props) {
  const [draft, setDraft] = useState<{ initial?: Menu; fromDay: boolean }>();
  return (
    <Surface>
      <main className="menu-manager min-h-dvh max-w-xl mx-auto py-6 px-[var(--gutter)]">
        {draft ? (
          <Editor {...props} {...draft} back={() => setDraft(undefined)} />
        ) : (
          <div className="pb-28">
            <Link
              className="flex gap-1 items-center h-11 w-fit text-sm font-semibold text-[var(--action)]"
              href="/mypage"
            >
              <ChevronLeft size={18} />
              マイページ
            </Link>
            <div className="flex items-center justify-between my-6">
              <h1 className="text-3xl font-bold tracking-tight">マイメニュー</h1>
              <span className="cp-muted">{props.menus?.length ?? 0} 件</span>
            </div>
            {[false, true].map((fromDay) => (
              <button
                key={String(fromDay)}
                className="flex w-full rounded-xl bg-[var(--soft)] items-center px-4 gap-4 mb-3 h-14 font-semibold text-[var(--action)]"
                onClick={() => setDraft({ fromDay })}
              >
                {fromDay ? <CalendarDays size={20} /> : <Plus size={20} />}
                {fromDay ? "食事記録から作成" : "食材を選んで作成"}
                <ChevronRight size={18} className="ml-auto" />
              </button>
            ))}
            <h2 className="mt-10 font-bold pb-3 border-b border-[var(--rule)]">保存したメニュー</h2>
            {!props.menus ? (
              <p role="status">読み込み中…</p>
            ) : !props.menus.length ? (
              <p className="cp-muted py-8">保存したメニューはありません。</p>
            ) : (
              props.menus.map((menu) => (
                <button
                  key={menu.id}
                  className="cp-row w-full text-left menu-summary"
                  onClick={() => setDraft({ initial: menu, fromDay: false })}
                >
                  <span className="grid min-w-0 flex-1 gap-1">
                    <strong>{menu.name}</strong>
                    <span className="truncate cp-muted">
                      {menu.items.map((item) => item.name).join("、")}
                    </span>
                    <span className="text-sm">{summary(menu.items)}</span>
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))
            )}
            <div className={dock}>
              <Link className="cp-button mb-3" data-tone="primary" href="/#menus">
                食事の追加画面へ
              </Link>
            </div>
          </div>
        )}
      </main>
    </Surface>
  );
}
