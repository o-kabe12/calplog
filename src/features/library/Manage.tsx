"use client";
import Link from "next/link";
import { useState, type ReactElement } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Plus, Search, Utensils } from "lucide-react";
import { Surface } from "../../components/ui/overlay";
import { Button, FavoriteButton } from "../../components/ui/controls";
import { Direct } from "../home/Direct";
import { dock } from "../home/Navigation";
import { type Library, detail, productItem, matches } from "./model";
import "../home/meal.css";

function Editor({
  library,
  id,
  trigger,
}: {
  library: Library;
  id?: string;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(false);
  const product = id ? library.products[id] : undefined;
  function done(ok: boolean) {
    setError(!ok);
    if (ok) setOpen(false);
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setError(false);
        setOpen(next);
      }}
    >
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="cp-backdrop" />
        <Dialog.Content className="cp-ui cp-modal meal" data-kind="sheet">
          <header className="flex items-center justify-between mb-5">
            <Dialog.Close aria-label="戻る" className="grid place-items-center">
              <ChevronLeft />
            </Dialog.Close>
            <Dialog.Title className="font-bold text-lg">
              {id ? "マイ食材を編集" : "マイ食材に登録"}
            </Dialog.Title>
            <span className="w-11" />
          </header>
          <Dialog.Description className="sr-only">
            商品に表示された基準と栄養成分を入力します。
          </Dialog.Description>
          <Direct
            day=""
            name=""
            manage={{
              product,
              favorite: !!id && !!library.favorites[id],
              store: (p, star) => done(library.store(id ?? "my_" + crypto.randomUUID(), p, star)),
            }}
          />
          {error && <p role="alert">保存できませんでした。</p>}
          {id && (
            <Dialog.Root open={confirm} onOpenChange={setConfirm}>
              <Dialog.Trigger asChild>
                <Button tone="danger" className="mt-2">
                  マイ食材から削除
                </Button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="cp-backdrop" />
                <Dialog.Content className="cp-ui cp-modal text-center">
                  <Dialog.Title className="font-bold text-lg">
                    マイ食材から削除しますか？
                  </Dialog.Title>
                  <Dialog.Description className="my-5">
                    {product?.name}
                    <br />
                    これまでの食事記録は残ります。
                  </Dialog.Description>
                  <div className="flex justify-evenly">
                    <Dialog.Close asChild>
                      <Button tone="soft">キャンセル</Button>
                    </Dialog.Close>
                    <Button
                      tone="danger"
                      onClick={() => {
                        setConfirm(false);
                        done(library.store(id, null, false));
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
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Manage({ library }: { library: Library }) {
  const [query, setQuery] = useState("");
  const foods = Object.entries(library.products);
  const visible = foods.filter(([, p]) => matches(p.name, query));
  return (
    <Surface>
      <main className="library-manage min-h-dvh mx-auto max-w-xl px-[var(--gutter)] pb-32 pt-5">
        <Link
          className="flex gap-1 items-center text-sm font-semibold text-[var(--action)] h-11 w-fit"
          href="/mypage"
        >
          <ChevronLeft size={19} />
          マイページ
        </Link>
        <div className="flex justify-between items-center mt-5">
          <h1 className="font-bold text-3xl tracking-tight">マイ食材</h1>
          <span className="cp-muted">{visible.length} 件</span>
        </div>
        {library.error && <p role="alert">マイ食材を読み込めませんでした。</p>}
        {foods.length ? (
          <>
            <div className="meal-search">
              <Search size={18} aria-hidden />
              <input
                aria-label="名前で検索"
                type="search"
                placeholder="名前で検索"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {!visible.length && <p className="cp-muted">該当する食材がありません</p>}
            <ul>
              {visible.map(([id, p]) => {
                const item = productItem(p);
                return (
                  <li
                    key={id}
                    className="flex items-center border-b border-[var(--rule)] min-h-[76px]"
                  >
                    <FavoriteButton
                      name={p.name}
                      selected={!!library.favorites[id]}
                      onChange={() => library.toggle({ id, item })}
                    />
                    <Editor
                      id={id}
                      library={library}
                      trigger={
                        <button className="min-w-0 flex-1 flex justify-between items-center text-left gap-2 py-3">
                          <span>
                            <strong className="block font-semibold">{p.name}</strong>
                            <span className="cp-muted text-[13px]">{detail(item)}</span>
                          </span>
                          <ChevronRight className="shrink-0 text-[var(--secondary)]" size={18} />
                        </button>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          !library.error && (
            <div className="text-center mt-[16vh]">
              <Utensils className="mx-auto text-[var(--action)] mb-6" size={32} />
              <h2 className="text-xl font-bold mb-4">よく食べるものを登録</h2>
              <p className="cp-muted leading-7">
                商品名と栄養成分を一度登録すれば、
                <br />
                次からは分量を選ぶだけで記録できます。
              </p>
            </div>
          )
        )}
        <div className={dock}>
          <Editor
            library={library}
            trigger={
              <Button className="mb-3">
                <Plus size={20} />
                食材を登録
              </Button>
            }
          />
        </div>
      </main>
    </Surface>
  );
}
