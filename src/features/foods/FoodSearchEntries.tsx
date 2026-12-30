import { useRef, useState, useEffect } from "react";
import { Search, X, ChevronRight } from "lucide-react";
import { type Food, searchFoods } from "./catalog";
import { portions } from "./portions";
import { Button, FavoriteButton } from "../../components/ui/controls";

import {
  catalogId,
  detail,
  matches,
  productItem,
  portionKey,
  type Choice,
  type Library,
} from "../library/model";
export function label(food: Food) {
  const match = food.label.match(/^(.+)（(.+)）$/);
  if (food.name.includes("にわとり") && !match) {
    const parts = food.name.split(" ");
    const kind = parts[3];
    const state = parts.slice(4).join("・");
    return [
      "鶏" + kind + (/^(もも|むね)$/.test(kind) ? "肉" : ""),
      (parts[2].includes("親・") ? "親鶏・" : "") + state,
    ];
  }
  return match && food.id !== "01088" ? [match[1], match[2]] : [food.label, food.preparation ?? ""];
}
type Props = {
  library?: Library;
  choose?: (choice: Choice) => void;
  query: string;
  change: (s: string) => void;
  select: (food: Food) => void;
  direct: () => void;
  weights?: Record<string, number>;
};
export default function FoodSearch({
  library,
  choose,
  query,
  change,
  select,
  direct,
  weights,
}: Props) {
  const [limit, setLimit] = useState(20);
  const ref = useRef<HTMLInputElement>(null);
  const member = !!library;
  useEffect(() => {
    if (member) ref.current?.focus();
  }, [member]);
  const active = !!query.trim();
  const hits = searchFoods(query);
  const products = Object.entries(library?.products ?? {}).filter(([, p]) =>
    matches(p.name, query),
  );
  return (
    <>
      <div className="meal-search">
        <Search size={19} aria-hidden />
        <input
          autoComplete="off"
          ref={ref}
          type="search"
          aria-label="食材名を入力"
          placeholder="食材名を入力"
          enterKeyHint="search"
          value={query}
          onChange={(e) => {
            change(e.target.value);
            setLimit(20);
          }}
        />
        {query && (
          <button
            aria-label="検索をクリア"
            onClick={() => {
              change("");
              ref.current?.focus();
            }}
          >
            <X size={18} />
          </button>
        )}
      </div>
      {!!products.length && library && (
        <div className="overflow-y-auto max-h-[30dvh]">
          <div className="flex justify-between text-sm pb-2 border-b border-[var(--rule)]">
            <strong>マイ食材</strong>
            <span className="cp-muted">{products.length} 件</span>
          </div>
          {products.map(([id, p]) => {
            const item = productItem(p);
            return (
              <div key={id} className="cp-row">
                <button className="flex-1 min-w-0 text-left" onClick={() => choose?.({ id, item })}>
                  <strong className="block">{p.name}</strong>
                  <span className="cp-muted">{detail(item)}</span>
                </button>
                <FavoriteButton
                  name={item.name}
                  selected={!!library.favorites[id]}
                  onChange={() => library.toggle({ id, item })}
                />
              </div>
            );
          })}
        </div>
      )}
      {(!products.length || !!hits.length) && (
        <div className="flex justify-between text-sm border-b border-[var(--rule)] pb-3">
          <strong>{active ? "検索結果" : "食材の例"}</strong>
          <span role="status" className="cp-muted">
            {active && hits.length + " 件"}
          </span>
        </div>
      )}
      {!hits.length ? (
        <div className="text-center py-9">
          {!products.length && <p className="mb-5">該当する食材がありません</p>}
          <Button tone="soft" onClick={direct}>
            直接入力する
          </Button>
        </div>
      ) : (
        <ul className="min-h-0 overflow-y-auto overscroll-contain" key={query}>
          {hits.slice(0, active ? limit : 4).map((food) => {
            const [name, detail] = label(food);
            const portion = portions[food.id];
            const grams = weights?.[portionKey(food.id)] ?? portion?.grams ?? 100;
            const basis = portion ? "1" + portion.unit + "（" + grams + " g）" : "100 g";
            return (
              <li key={food.id} className="flex items-center">
                {library && food.calories.value !== null && food.protein.value !== null && (
                  <FavoriteButton
                    name={food.label}
                    selected={!!library.favorites[catalogId(food.id)]}
                    onChange={() =>
                      library.toggle({
                        id: catalogId(food.id),
                        item: {
                          name: food.label,
                          unit: portion?.unit ?? "g",
                          quantity: portion ? 1 : 100,
                          calories: (food.calories.value! * grams) / 100,
                          protein: (food.protein.value! * grams) / 100,
                        },
                      })
                    }
                  />
                )}
                <button onClick={() => select(food)} className="cp-row w-full text-left">
                  <span className="flex-1 min-w-0">
                    <strong className="block font-medium">{name}</strong>
                    <span className="cp-muted block text-[13px]">
                      {active
                        ? detail
                        : basis +
                          " あたり　" +
                          Math.round(((food.calories.value ?? 0) * grams) / 100) +
                          " kcal"}
                    </span>
                  </span>
                  {active ? (
                    <ChevronRight size={20} className="text-[var(--secondary)]" aria-hidden />
                  ) : (
                    <span className="text-xs font-semibold text-[var(--action)]">分量を選ぶ</span>
                  )}
                </button>
              </li>
            );
          })}
          {active && hits.length > limit && (
            <li>
              <Button tone="text" onClick={() => setLimit(limit + 20)}>
                さらに表示
              </Button>
            </li>
          )}
        </ul>
      )}
    </>
  );
}
