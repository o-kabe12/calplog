import { ChevronLeft, ChevronRight } from "lucide-react";
import * as Tabs from "@radix-ui/react-tabs";
import { Graphs } from "./Graphs";
import { shiftMonth } from "./calendar";
import { StatusMark } from "./StatusMark";
import { useMonth } from "./useMonth";
import { labels, metrics } from "../goals/model";

type Props = {
  graph: boolean;
  uid: string;
  month: string;
  today: string;
  move: (month: string) => void;
  open: (day: string) => void;
};
export function Calendar({ graph, uid, month, today, move, open }: Props) {
  const current = today.slice(0, 7);
  return (
    <>
      <div className="flex items-center justify-between h-11">
        <h1 className="text-[26px] font-bold">記録</h1>
        {!graph && (
          <button
            className="text-[15px] font-semibold text-[var(--action)]"
            onClick={() => move(current)}
          >
            今月
          </button>
        )}
      </div>
      <Tabs.Root
        value={graph ? "graph" : "calendar"}
        onValueChange={(tab) =>
          window.history.replaceState(
            null,
            "",
            tab === "graph" ? "/records?month=" + month + "&tab=graph" : "/records?month=" + month,
          )
        }
        className="mt-3"
      >
        <Tabs.List aria-label="表示方法" className="grid grid-cols-2 border-b border-[var(--rule)]">
          {["カレンダー", "グラフ"].map((title, i) => (
            <Tabs.Trigger
              key={title}
              value={i ? "graph" : "calendar"}
              className="h-[52px] text-[15px] font-semibold text-[var(--secondary)] border-b-[3px] border-transparent data-[state=active]:border-[var(--action)] data-[state=active]:text-[var(--action)]"
            >
              {title}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="calendar">
          <MonthView key={month} {...{ uid, month, today, move, open }} />
        </Tabs.Content>
        <Tabs.Content value="graph">
          <Graphs uid={uid} today={today} />
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}
function MonthView({ uid, month, today, move, open }: Omit<Props, "graph">) {
  const { data, error, offset } = useMonth(uid, month);
  const current = today.slice(0, 7);
  return (
    <>
      {" "}
      <div className="flex items-center justify-between mt-6">
        <button
          aria-label="前の月"
          className="grid place-items-center text-[var(--action)]"
          disabled={month === "1000-01"}
          onClick={() => move(shiftMonth(month, -1))}
        >
          <ChevronLeft size={22} />
        </button>
        <h2 aria-live="polite" className="text-[19px] font-bold">
          {month.slice(0, 4)}年 {Number(month.slice(5))}月
        </h2>
        <button
          aria-label="次の月"
          disabled={month >= current}
          className="grid place-items-center text-[var(--action)]"
          onClick={() => move(shiftMonth(month, 1))}
        >
          <ChevronRight />
        </button>
      </div>
      {error ? (
        <p role="alert">記録を読み込めませんでした。</p>
      ) : !data ? (
        <p role="status">読み込み中…</p>
      ) : (
        <>
          <div
            aria-hidden
            className="grid grid-cols-7 text-center text-[13px] text-[var(--secondary)] border-b border-[var(--rule)] py-3 mt-1"
          >
            {Array.from("日月火水木金土", (x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 mt-1 gap-y-[5px]">
            {data.map(({ day, status }, i) => {
              const future = day > today;
              const description = status
                ? metrics.map((k) => labels[k] + status[k]).join("、")
                : "未記録";
              return (
                <button
                  key={day}
                  aria-current={day === today ? "date" : undefined}
                  style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                  aria-label={day + (future ? " 未来日" : " " + description)}
                  disabled={future}
                  onClick={() => open(day)}
                  className="min-w-0! w-full max-w-[42px] justify-self-center h-14 flex flex-col items-center justify-center gap-1.5 text-[17px] font-medium rounded-xl aria-[current=date]:text-[var(--action)] aria-[current=date]:bg-[var(--soft)] aria-[current=date]:font-bold"
                >
                  {i + 1}
                  <span className="flex gap-1.5 h-2">
                    {status &&
                      !future &&
                      metrics.map((k) => <StatusMark key={k} status={status[k]} />)}
                  </span>
                </button>
              );
            })}
          </div>
          <section className="border-t border-[var(--rule)] mt-8 pt-5 text-[13px] text-[var(--secondary)]">
            <h3 className="flex justify-between text-[15px] font-semibold text-[var(--ink)]">
              食事の記録
              <strong className="text-[17px] text-[var(--action)]">
                {data.filter((d) => d.status && d.day <= today).length} 日
              </strong>
            </h3>
            <p className="mt-3">左：カロリー　 右：タンパク質</p>
            <div className="flex flex-wrap gap-x-3 justify-between mt-2">
              {(["達成", "不足", "範囲超過", "目標なし"] as const).map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <StatusMark status={s} />
                  {s}
                </span>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
