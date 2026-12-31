"use client";
import { useEffect, useState, useRef, type ReactElement } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { ChevronLeft, Search, Pencil, Copy, ChevronRight } from "lucide-react";
import { MenuList, AdjustGroup, CopyDay, type Groups } from "../menus/MealMenus";
import { Button } from "../../components/ui/controls";
import FoodSearch from "../foods/FoodSearchEntries";
import { foodsById, type Food } from "../foods/catalog";
import type { Entry, SavedEntry, SaveMeal } from "../records/entries";
import { localDay } from "../records/entries";
import { Choices, ProductAmount } from "../library/Choices";
import {
  catalogId,
  foodOf,
  productItem,
  type Product,
  type Choice,
  type Library,
  type Registration,
} from "../library/model";
import { validEntry } from "./useToday";
import { Direct } from "./Direct";
import { Amount } from "./Amount";
import "./meal.css";

type Props = {
  groups?: Groups;
  existing?: SavedEntry[];
  library?: Library;
  day: string;
  add: SaveMeal;
  original?: SavedEntry;
  count?: number;
  weights?: Record<string, number>;
  remember?: (key: string, n: number) => boolean;
  historical?: boolean;
  trigger: ReactElement;
};
export function AddMeal(props: Props) {
  const [open, setOpen] = useState(false);
  const [initialTab, setInitialTab] = useState<string>();
  const ready = !!props.groups && !props.original && !props.historical && !!props.existing;
  useEffect(() => {
    if (!ready) return;
    function launch() {
      const tab = location.hash.slice(1);
      if (!["menus", "direct", "search"].includes(tab)) return;
      window.history.replaceState(window.history.state, "", location.pathname + location.search);
      setInitialTab(tab);
      setOpen(true);
    }
    const frame = requestAnimationFrame(launch);
    window.addEventListener("hashchange", launch);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", launch);
    };
  }, [ready]);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        setInitialTab(undefined);
      }}
    >
      <Dialog.Trigger asChild>{props.trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="cp-backdrop" />
        <Sheet
          {...props}
          initialTab={initialTab}
          close={() => {
            setOpen(false);
            setInitialTab(undefined);
          }}
        />
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Sheet({
  groups,
  existing,
  initialTab,
  library,
  day,
  add,
  original,
  count,
  weights,
  remember,
  historical,
  close,
}: Props & { initialTab?: string; close: () => void }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState(initialTab ?? (library ? "history" : "search"));
  const [copying, setCopying] = useState(false);
  const [group, setGroup] = useState<SavedEntry[]>();
  const [adjusting, setAdjusting] = useState(false);
  const [notice, setNotice] = useState("");
  function addGroup(items: Parameters<Groups["add"]>[0]) {
    const rows = groups && (historical || day === localDay()) ? groups.add(items) : null;
    if (!rows) {
      setError("追加できませんでした。対象日と同期状態を確認してください。");
      return;
    }
    setLast(undefined);
    setError("");
    setNotice("");
    if (copying) {
      setCopying(false);
      setNotice(rows.length + "件を今日にコピーしました");
    } else setGroup(rows);
  }
  function back() {
    setGroup(undefined);
    setCopying(false);
    setAdjusting(false);
    setError("");
  }
  const [choice, setChoice] = useState<Choice>();
  function select(item: Choice) {
    submitted.current = false;
    setChoice(item);
    setFood(foodOf(item.id));
  }
  const [name, setName] = useState("");
  const [food, setFood] = useState<Food | undefined>(
    original?.foodId ? foodsById.get(original.foodId) : undefined,
  );
  const [last, setLast] = useState<SavedEntry>();
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    function resize() {
      if (!viewport || !ref.current) return;
      ref.current.style.setProperty("--available", viewport.height + "px");
      ref.current.style.setProperty(
        "--offset",
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + "px",
      );
    }
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
    };
  }, []);
  function write(
    row: Entry,
    id: string,
    action: Parameters<SaveMeal>[2],
    registration?: Registration,
  ) {
    if (
      !ref.current ||
      (!historical && day !== localDay()) ||
      !(registration ? add(row, id, action, registration) : add(row, id, action))
    ) {
      setError("保存できませんでした。日付と同期状態を確認してください。");
      return false;
    }
    setError("");
    return true;
  }
  function save(
    row: Entry,
    options?: { product?: Product; favorite: boolean },
    source = choice?.id,
  ) {
    if (submitted.current) return false;
    const id = original?.id ?? day + "_" + crypto.randomUUID();
    const registration =
      library && !original
        ? {
            id:
              source ??
              (row.foodId
                ? catalogId(row.foodId)
                : (options?.product ? "my_" : "direct_") + crypto.randomUUID()),
            ...options,
          }
        : undefined;
    if (!validEntry(row) || !write(row, id, original ? "edit" : "add", registration)) return false;
    setNotice("");
    submitted.current = true;
    if (original) close();
    else {
      setLast({ ...row, id });
      setQuery("");
      setFood(undefined);
      setName("");
      setChoice(undefined);
      if (tab === "direct") setTab(library ? "history" : "search");
    }
    return true;
  }
  const searching = library && tab === "search";
  const choosing = food || original || choice;
  function quick(c: Choice) {
    submitted.current = false;
    if (!save({ ...c.item, date: day }, undefined, c.id))
      setError("分量と保存状態を確認してください。");
  }
  return (
    <Dialog.Content
      ref={ref}
      className="cp-ui cp-modal meal"
      data-kind="sheet"
      data-group={copying ? "copy" : group ? "group" : undefined}
      data-library={library && !choosing && tab !== "direct" ? "list" : undefined}
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        ref.current?.focus();
      }}
    >
      {groups && (copying || group) ? (
        <>
          <header className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-lg font-bold">
              {copying ? "前日の食事をコピー" : adjusting ? "今回の分量を変更" : "今回の食事を調整"}
            </Dialog.Title>
            <Button tone="text" onClick={copying ? back : close}>
              {copying ? "戻る" : "完了"}
            </Button>
          </header>
          <Dialog.Description className="sr-only">
            対象の食材と分量を確認できます。
          </Dialog.Description>
          {group ? (
            <AdjustGroup initial={group} save={add} back={back} onTitle={setAdjusting} />
          ) : (
            <CopyDay uid={groups.uid} day={day} existing={existing ?? []} submit={addGroup} />
          )}
          {error && <p role="alert">{error}</p>}
        </>
      ) : (
        <>
          <header className="flex items-center justify-between mb-4">
            {choosing && (
              <button
                className="grid place-items-center"
                aria-label="戻る"
                onClick={() => {
                  if (original) close();
                  else {
                    setFood(undefined);
                    setChoice(undefined);
                  }
                }}
              >
                <ChevronLeft />
              </button>
            )}
            <Dialog.Title className="text-lg font-bold">
              {original ? "記録を編集" : choosing ? "分量を選ぶ" : "食事を追加"}
            </Dialog.Title>
            {searching && !choosing ? (
              <Button
                tone="text"
                onClick={() => {
                  setTab("history");
                  setQuery("");
                }}
              >
                戻る
              </Button>
            ) : choosing ? (
              <span className="w-11" />
            ) : (
              <Dialog.Close className="font-semibold text-[var(--action)]">完了</Dialog.Close>
            )}
          </header>
          <Dialog.Description className="sr-only">食材と分量を記録します。</Dialog.Description>
          {choice && !food ? (
            <ProductAmount
              day={day}
              item={choice.item}
              basis={
                library?.products[choice.id]
                  ? productItem(library.products[choice.id])
                  : choice.item
              }
              save={save}
            />
          ) : choosing ? (
            <Amount
              initial={choice ? { ...choice.item, date: day } : undefined}
              {...{ food, original, day, weights, remember, save }}
              remove={() => setConfirm(true)}
            />
          ) : (
            <Tabs.Root
              value={tab}
              onValueChange={(v) => {
                submitted.current = false;
                setNotice("");
                setTab(v);
                setError("");
              }}
              className={tab === "menus" ? "min-h-0 flex flex-col flex-1" : "min-h-0 flex flex-col"}
            >
              {library?.error && <p role="alert">食材の読み込みに失敗しました。</p>}
              {library ? (
                <Tabs.List
                  aria-label="食事の入力方法"
                  className={searching ? "hidden" : "library-tabs"}
                  data-menus={!!groups}
                >
                  <Tabs.Trigger value="search">
                    <Search size={18} aria-hidden />
                    食材を検索
                  </Tabs.Trigger>
                  <Tabs.Trigger value="history">履歴</Tabs.Trigger>
                  <Tabs.Trigger value="favorites">お気に入り</Tabs.Trigger>
                  {groups && <Tabs.Trigger value="menus">マイメニュー</Tabs.Trigger>}
                  <Tabs.Trigger value="direct">直接入力</Tabs.Trigger>
                </Tabs.List>
              ) : (
                <Tabs.List aria-label="食事の入力方法" className="cp-options">
                  <Tabs.Trigger value="search">
                    <Search size={17} aria-hidden />
                    食材を検索
                  </Tabs.Trigger>
                  <Tabs.Trigger value="direct">
                    <Pencil size={17} aria-hidden />
                    直接入力
                  </Tabs.Trigger>
                </Tabs.List>
              )}
              {groups && (
                <Tabs.Content
                  value="menus"
                  className="min-h-0 data-[state=active]:flex flex-col flex-1"
                >
                  <MenuList uid={groups.uid} select={(menu) => addGroup(menu.items)} />
                </Tabs.Content>
              )}
              {library &&
                ["history", "favorites"].map((key) => (
                  <Tabs.Content key={key} className="min-h-0 overflow-auto" value={key}>
                    {key === "history" && groups && !historical && (
                      <button
                        className="flex w-full items-center gap-3 text-[var(--action)] font-semibold bg-[var(--soft)] rounded-xl px-4 py-4 my-3"
                        onClick={() => {
                          setCopying(true);
                          setError("");
                        }}
                      >
                        <Copy size={19} />
                        前日の食事をコピー
                        <ChevronRight className="ml-auto" size={18} />
                      </button>
                    )}
                    <Choices
                      library={library}
                      history={key === "history"}
                      select={select}
                      quick={quick}
                      weights={weights}
                    />
                  </Tabs.Content>
                ))}
              <Tabs.Content className="min-h-0 data-[state=active]:flex flex-col" value="search">
                <FoodSearch
                  library={library}
                  choose={select}
                  query={query}
                  change={setQuery}
                  select={(item) => {
                    submitted.current = false;
                    setFood(item);
                  }}
                  weights={weights}
                  direct={() => {
                    submitted.current = false;
                    setName(query.trim());
                    setTab("direct");
                  }}
                />
              </Tabs.Content>
              <Tabs.Content value="direct" className="overflow-auto mt-5">
                <Direct member={!!library} day={day} name={name} save={save} />
              </Tabs.Content>
            </Tabs.Root>
          )}
          {error && (
            <p role="alert" className="cp-error">
              {error}
            </p>
          )}
          {!choosing && notice && (
            <p className="meal-toast" role="status">
              {notice}
            </p>
          )}
          {!choosing && last && (!library || tab === "favorites" || tab === "history") ? (
            <div className="meal-toast" role="status">
              <span>{last.name}を追加しました</span>
              <button
                onClick={() => {
                  if (write(last, last.id, "delete")) setLast(undefined);
                }}
              >
                元に戻す
              </button>
            </div>
          ) : (
            !choosing &&
            tab === "search" &&
            !query && (
              <p className="cp-muted mt-4 text-center">
                {historical ? day : "今日の食事"}　{count ?? 0} 件
              </p>
            )
          )}
          {!choosing && tab === "search" && (
            <details className="cp-muted mt-2 text-xs">
              <summary>食品データの出典</summary>文部科学省「
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href="https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html"
              >
                日本食品標準成分表（八訂）増補2023年
              </a>
              」第2章。CalPlogが食品名・別名を整理し、可食部100gの値から換算。杯・個・パックの重量は目安です。
            </details>
          )}
          {original && (
            <Dialog.Root open={confirm} onOpenChange={setConfirm}>
              <Dialog.Portal>
                <Dialog.Overlay className="cp-backdrop" />
                <Dialog.Content className="cp-ui cp-modal text-center">
                  <Dialog.Title className="font-bold text-lg">記録を削除しますか？</Dialog.Title>
                  <Dialog.Description className="my-5">
                    {original.name}　{original.quantity} {original.unit}
                    <br />
                    {day} の合計から差し引かれます。
                  </Dialog.Description>
                  <div className="flex justify-evenly">
                    <Dialog.Close asChild>
                      <Button tone="soft">キャンセル</Button>
                    </Dialog.Close>
                    <Button
                      tone="danger"
                      onClick={() => {
                        setConfirm(false);
                        if (write(original, original.id, "delete")) close();
                      }}
                    >
                      削除する
                    </Button>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          )}
        </>
      )}
    </Dialog.Content>
  );
}
