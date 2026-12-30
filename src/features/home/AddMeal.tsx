"use client";
import { useEffect, useState, useRef, type ReactElement } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { ChevronLeft, Search, Pencil } from "lucide-react";
import { Button } from "../../components/ui/controls";
import FoodSearch from "../foods/FoodSearchEntries";
import { foodsById, type Food } from "../foods/catalog";
import type { Entry, SavedEntry, SaveMeal } from "../records/entries";
import { localDay } from "../records/entries";
import { Direct } from "./Direct";
import { Amount } from "./Amount";
import "./meal.css";

type Props = {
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
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{props.trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="cp-backdrop" />
        <Sheet {...props} close={() => setOpen(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Sheet({
  day,
  add,
  original,
  count,
  weights,
  remember,
  historical,
  close,
}: Props & { close: () => void }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("search");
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
  function write(row: Entry, id: string, action: Parameters<SaveMeal>[2]) {
    if (!ref.current || (!historical && day !== localDay()) || !add(row, id, action)) {
      setError("保存できませんでした。日付と同期状態を確認してください。");
      return false;
    }
    setError("");
    return true;
  }
  function save(row: Entry) {
    if (submitted.current) return false;
    const id = original?.id ?? day + "_" + crypto.randomUUID();
    if (!write(row, id, original ? "edit" : "add")) return false;
    submitted.current = true;
    if (original) close();
    else {
      setLast({ ...row, id });
      setQuery("");
      setFood(undefined);
      setName("");
      setTab("search");
    }
    return true;
  }
  const choosing = food || original;
  return (
    <Dialog.Content
      ref={ref}
      className="cp-ui cp-modal meal"
      data-kind="sheet"
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        ref.current?.focus();
      }}
    >
      <header className="flex items-center justify-between mb-4">
        {choosing && (
          <button
            className="grid place-items-center"
            aria-label="戻る"
            onClick={() => (original ? close() : setFood(undefined))}
          >
            <ChevronLeft />
          </button>
        )}
        <Dialog.Title className="text-lg font-bold">
          {original ? "記録を編集" : food ? "分量を選ぶ" : "食事を追加"}
        </Dialog.Title>
        {choosing ? (
          <span className="w-11" />
        ) : (
          <Dialog.Close className="font-semibold text-[var(--action)]">完了</Dialog.Close>
        )}
      </header>
      <Dialog.Description className="sr-only">食材と分量を記録します。</Dialog.Description>
      {choosing ? (
        <Amount
          {...{ food, original, day, weights, remember, save }}
          remove={() => setConfirm(true)}
        />
      ) : (
        <Tabs.Root
          value={tab}
          onValueChange={(v) => {
            submitted.current = false;
            setTab(v);
            setError("");
          }}
          className="min-h-0 flex flex-col"
        >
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
          <Tabs.Content className="min-h-0 data-[state=active]:flex flex-col" value="search">
            <FoodSearch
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
            <Direct day={day} name={name} save={save} />
          </Tabs.Content>
        </Tabs.Root>
      )}
      {error && (
        <p role="alert" className="cp-error">
          {error}
        </p>
      )}
      {!choosing && last ? (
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
    </Dialog.Content>
  );
}
