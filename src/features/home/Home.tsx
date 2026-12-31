import { useState } from "react";
import { Plus, Utensils } from "lucide-react";
import Decimal from "decimal.js";
import { Button, Nutrient, FoodRow } from "../../components/ui/controls";
import { Surface } from "../../components/ui/overlay";
import { useAuth } from "../auth/AuthProvider";
import { displayTotals, sumRows } from "../foods/calculate";
import type { SaveMeal, SavedEntry } from "../records/entries";
import type { useMemberDay } from "./useMemberDay";
import { Navigation, dock } from "./Navigation";
import { AddMeal } from "./AddMeal";

function Metric({
  value,
  unit,
  label,
  target,
}: {
  value: number;
  unit: "kcal" | "g";
  label: string;
  target?: number | null;
}) {
  const digits = unit === "g" ? 1 : 0;
  const diff = target ? new Decimal(target).minus(value).toDecimalPlaces(digits) : null;
  return (
    <div>
      <Nutrient
        label={label}
        unit={unit}
        value={value.toLocaleString("ja-JP", { minimumFractionDigits: digits })}
        percent={target ? Math.round((value / target) * 100) : undefined}
      />
      {diff && (
        <span className="cp-muted ml-2">
          {diff.isZero()
            ? "目標どおり"
            : (diff.isNegative() ? "超過 " : "あと ") + diff.abs().toString() + " " + unit}
        </span>
      )}
    </div>
  );
}
type Props = {
  rows?: SavedEntry[];
  add: SaveMeal;
  member?: Omit<ReturnType<typeof useMemberDay>, "remember" | "weights" | "library" | "groups"> &
    Partial<Pick<ReturnType<typeof useMemberDay>, "weights" | "remember" | "library" | "groups">>;
  unavailable?: boolean;
};
export function Home({ rows, add, member, unavailable }: Props) {
  const { login, busy, today } = useAuth();
  const [all, setAll] = useState(false);
  const props = {
    library: member?.library,
    day: today.day,
    add,
    weights: member?.weights,
    remember: member?.remember,
  };
  const totals = sumRows(rows ?? []);
  const weight = member?.weight;
  return (
    <Surface>
      <main className="mx-auto min-h-dvh max-w-xl px-[var(--gutter)] pt-5 pb-[calc(180px+env(safe-area-inset-bottom))]">
        <header className="flex items-center justify-between mb-9">
          <h1 className="text-[26px] font-extrabold tracking-tight text-[var(--action)]">
            CalPlog
          </h1>
          {member ? (
            <time className="cp-muted py-3" dateTime={today.day}>
              {new Date(today.day + "T12:00:00").toLocaleDateString("ja-JP", {
                month: "long",
                day: "numeric",
                weekday: "short",
              })}
            </time>
          ) : (
            <button
              className="text-sm font-semibold text-[var(--action)]"
              disabled={busy}
              onClick={login}
            >
              Googleでログイン
            </button>
          )}
        </header>
        {member?.error ? (
          <p role="alert">記録を読み込めませんでした。</p>
        ) : !rows ? (
          <p role="status">読み込み中…</p>
        ) : (
          <>
            <section
              aria-label="今日の合計"
              aria-live="polite"
              className="grid grid-cols-2 gap-4 mb-10"
            >
              <Metric
                label="カロリー"
                value={totals.calories}
                unit="kcal"
                target={member?.goals.calories}
              />
              <Metric
                label="タンパク質"
                value={totals.protein}
                unit="g"
                target={member?.goals.protein}
              />
            </section>
            <div className="flex items-center justify-between min-h-12 border-b border-[var(--rule)]">
              <h2 className="font-bold text-lg">今日の食事</h2>
              {rows.length > 3 ? (
                <button
                  className="text-sm font-semibold text-[var(--action)]"
                  aria-expanded={all}
                  onClick={() => setAll(!all)}
                >
                  {all ? "閉じる" : "全" + rows.length + "件を見る"}
                </button>
              ) : (
                <span className="cp-muted">{rows.length} 件</span>
              )}
            </div>
            {rows.length ? (
              <ul>
                {(all ? rows : rows.slice(0, 3)).map((row) => {
                  const v = displayTotals(row);
                  return (
                    <li key={row.id}>
                      <AddMeal
                        {...props}
                        original={row}
                        trigger={
                          <button className="w-full text-left">
                            <FoodRow name={row.name} detail={row.quantity + " " + row.unit}>
                              <div className="shrink-0 text-right">
                                <strong>{v.calories} kcal</strong>
                                <div className="cp-muted">
                                  <span aria-hidden>P </span>
                                  <span className="sr-only">タンパク質 </span>
                                  {v.protein.toFixed(1)} g
                                </div>
                              </div>
                            </FoodRow>
                            <span className="sr-only">記録を編集</span>
                          </button>
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="py-12 text-center">
                <Utensils className="mx-auto mb-4 text-[var(--action)]" aria-hidden />
                <p className="font-semibold">食べたものを追加しましょう</p>
                <p className="cp-muted mt-2">
                  {member ? "追加した食事は自動で保存されます。" : "ログインせずに計算できます。"}
                </p>
              </div>
            )}
          </>
        )}
        {member && (
          <div className="cp-row justify-between mt-6">
            <h2 className="font-bold">体重</h2>
            <span>
              {weight ? (weight.date !== today.day ? "前回 " : "") + weight.kg + " kg" : "未登録"}
            </span>
          </div>
        )}
        {member?.failed && <p role="alert">目標または体重を取得できませんでした。</p>}
      </main>
      <footer className={dock}>
        {!member && (
          <p className="cp-muted text-center mb-3" role="status">
            {unavailable
              ? "端末に保存できません。この画面を閉じると入力が消えます。"
              : "この端末で今日の23:59まで保持されます。"}
          </p>
        )}
        <AddMeal
          {...props}
          groups={member?.groups}
          existing={rows}
          count={rows?.length}
          trigger={
            <Button disabled={busy || !!member?.error || !rows} className="w-full mb-3">
              <Plus aria-hidden size={22} />
              食事を追加
            </Button>
          }
        />
        {member && <Navigation />}
      </footer>
    </Surface>
  );
}
