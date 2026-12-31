import Decimal from "decimal.js";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "../../components/ui/controls";
import { displayTotals, rawTotals } from "../foods/calculate";
import { labels, metrics, metricStatus, units, type Goals } from "../goals/model";
import { useGoals } from "../goals/useGoals";
import { AddMeal } from "../home/AddMeal";
import { dock } from "../home/Navigation";
import { useMealWrites } from "../home/useMemberDay";
import { DayWeight } from "../profile/WeightEntry";
import { StatusMark } from "./StatusMark";
import { useEntries } from "./useEntries";
import type { SavedEntry } from "./entries";

function Summary({ rows, goals }: { rows: SavedEntry[]; goals: Goals }) {
  const raw = rawTotals(rows);
  const total = displayTotals(raw);
  return (
    <section
      aria-label="この日の合計"
      aria-live="polite"
      className="grid grid-cols-2 gap-[22px] mt-1"
    >
      {metrics.map((key) => {
        const target = goals[key];
        const state = metricStatus(key, raw[key], target);
        const unit = units[key];
        const digits = key === "protein" ? 1 : 0;
        const diff = new Decimal(raw[key]).minus(target ?? 0);
        const percent = target
          ? new Decimal(raw[key]).times(100).div(target).round().toNumber()
          : 0;
        const abs = diff.abs().toDecimalPlaces(digits);
        const delta = diff.isZero()
          ? "±0"
          : (diff.isPositive() ? "+" : "−") +
            (abs.isZero() ? (digits ? "<0.1" : "<1") : abs.toString());
        return (
          <div
            key={key}
            className={
              state === "範囲超過" ? "text-[light-dark(#9c6013,#ffbf70)]" : "text-[var(--action)]"
            }
          >
            <div className="min-h-5 flex items-center gap-2 font-semibold text-xs">
              {rows.length > 0 && target !== null && (
                <>
                  <StatusMark status={state} />
                  {state}
                </>
              )}
            </div>
            <h2 className="cp-muted">{labels[key]}</h2>
            <p className="mt-1 text-[var(--ink)]">
              <strong className="text-[clamp(1.75rem,10.25vw,40px)] tracking-[-0.045em]">
                {total[key].toLocaleString("ja-JP", { minimumFractionDigits: digits })}
              </strong>{" "}
              <span className="cp-muted">{unit}</span>
            </p>
            {target ? (
              <>
                <details>
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="sr-only">{labels[key]}の目標を確認</span>
                    <span className="block rounded h-[5px] bg-[var(--rule)] mt-2">
                      <span
                        className="block rounded h-full bg-current"
                        style={{ width: Math.min(percent, 100) + "%" }}
                      />
                    </span>
                    <span className="flex flex-wrap justify-between text-[13px] mt-2">
                      <strong>{percent}%</strong>
                      <span className="text-[var(--secondary)]">
                        {delta} {unit}
                      </span>
                    </span>
                  </summary>
                  <p className="cp-muted mt-2">
                    目標 {target.toLocaleString("ja-JP", { maximumSignificantDigits: 15 })} {unit}
                  </p>
                </details>
              </>
            ) : (
              <p className="mt-4 min-h-7 text-[13px] text-[var(--secondary)]">目標なし</p>
            )}
          </div>
        );
      })}
    </section>
  );
}
type Props = {
  uid: string;
  day: string;
  today: string;
  change: (delta: number) => void;
  back: () => void;
};
export function DayDetail({ uid, day, today, change, back }: Props) {
  const { data: rows, error } = useEntries(uid, day);
  const targets = useGoals(uid, day);
  const writes = useMealWrites(uid, day);
  const props = { ...writes, day, historical: true };
  return (
    <main className="max-w-xl mx-auto px-[var(--gutter)] pt-2 pb-[calc(128px+env(safe-area-inset-bottom))] min-h-dvh">
      <button
        onClick={back}
        className="flex items-center gap-1 -ml-1 text-[var(--action)] text-sm font-semibold"
      >
        <ChevronLeft size={21} />
        カレンダー
      </button>
      <header className="flex items-center mt-3 gap-1">
        <h1 className="text-[clamp(1.125rem,6.15vw,24px)] font-bold flex-1" aria-live="polite">
          <time dateTime={day}>
            {new Date(day + "T12:00:00").toLocaleDateString("ja-JP", {
              month: "long",
              day: "numeric",
              weekday: "short",
            })}
          </time>
        </h1>
        <button
          aria-label="前の日"
          className="grid place-items-center"
          disabled={day === "1000-01-01"}
          onClick={() => change(-1)}
        >
          <ChevronLeft size={21} />
        </button>
        <button
          aria-label="次の日"
          className="grid place-items-center"
          disabled={day >= today}
          onClick={() => change(1)}
        >
          <ChevronRight size={23} />
        </button>
      </header>
      {error || targets?.error ? (
        <p role="alert">記録または目標を読み込めませんでした。</p>
      ) : !rows || !targets ? (
        <p role="status">読み込み中…</p>
      ) : (
        <>
          <Summary rows={rows} goals={targets.goals} />
          <DayWeight uid={uid} day={day} />
          <header className="mt-6 flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <h2 className="font-bold text-[17px]">食事</h2>
            <span className="cp-muted">{rows.length} 件</span>
          </header>
          {!rows.length ? (
            <div className="text-center mt-20">
              <p className="font-semibold">食事の記録はありません</p>
              <p className="cp-muted mt-2">この日にも食事を追加できます</p>
            </div>
          ) : (
            <ul>
              {rows.map((row) => {
                const v = displayTotals(row);
                return (
                  <li key={row.id}>
                    <AddMeal
                      {...props}
                      original={row}
                      trigger={
                        <button className="grid grid-cols-[1fr_auto_minmax(4rem,29%)_18px] gap-x-2 items-center text-left w-full min-h-[49px]! border-b border-[var(--rule)] py-1">
                          <span className="text-sm font-semibold">{row.name}</span>
                          <span className="text-[13px] text-[var(--secondary)]">
                            {row.quantity} {row.unit}
                          </span>
                          <span className="text-right text-sm font-semibold">
                            {v.calories} kcal
                            <span className="block text-xs font-normal text-[var(--secondary)]">
                              P {v.protein.toFixed(1)} g
                            </span>
                          </span>
                          <ChevronRight className="text-[var(--secondary)]" size={18} />
                          <span className="sr-only">記録を編集</span>
                        </button>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
          <div className={dock + " pb-[calc(1.5rem+env(safe-area-inset-bottom))]!"}>
            <AddMeal
              {...props}
              existing={rows}
              count={rows.length}
              trigger={
                <Button className="w-full">
                  <Plus aria-hidden size={21} />
                  食事を追加
                </Button>
              }
            />
          </div>
        </>
      )}
    </main>
  );
}
