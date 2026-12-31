import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { labels, units, metrics } from "../goals/model";
import { useNutritionRange, useWeightRange } from "./useMonth";
import {
  rangeDays,
  periods,
  nutritionSeries,
  type Metric,
  type Period,
  type Series,
} from "./graphData";
import { GraphPlot, number, short } from "./GraphPlot";

const titles = { ...labels, weight: "体重" };
export function Graphs({ uid, today }: { uid: string; today: string }) {
  const params = useSearchParams();
  const [metric, setMetric] = useState<Metric>(
    params.get("metric") === "weight" ? "weight" : "calories",
  );
  const [period, setPeriod] = useState<Period>("1か月");
  const days = rangeDays(today, period);
  const key = period + today;
  return (
    <>
      <div
        role="group"
        aria-label="項目"
        className="mt-[22px] grid grid-cols-3 bg-[var(--field)] rounded-xl p-[3px] text-sm font-semibold text-[var(--secondary)]"
      >
        {[...metrics, "weight" as const].map((k) => (
          <button
            key={k}
            className="min-h-0! h-[39px] rounded-[10px] aria-pressed:bg-[var(--action)] aria-pressed:text-[var(--surface)]"
            aria-pressed={metric === k}
            onClick={() => setMetric(k)}
          >
            {titles[k]}
          </button>
        ))}
      </div>
      <div
        role="group"
        aria-label="集計期間"
        className="mt-[19px] grid grid-cols-5 text-sm font-semibold text-[var(--secondary)]"
      >
        {periods.map((p) => (
          <button
            key={p}
            className="min-h-0! h-[34px] rounded-full aria-pressed:bg-[var(--soft)] aria-pressed:text-[var(--action)]"
            aria-pressed={period === p}
            onClick={() => setPeriod(p)}
          >
            {p}
          </button>
        ))}
      </div>
      {metric === "weight" ? (
        <Weight key={key} {...{ uid, days, period }} />
      ) : (
        <Nutrition key={key} {...{ uid, days, period, metric }} />
      )}
    </>
  );
}
type QueryProps = { uid: string; days: string[]; period: Period };
function Weight({ uid, days, period }: QueryProps) {
  return <Chart {...useWeightRange(uid, days)} metric="weight" period={period} />;
}
function Nutrition({
  uid,
  days,
  period,
  metric,
}: QueryProps & { metric: Exclude<Metric, "weight"> }) {
  const { data, error } = useNutritionRange(uid, days);
  return (
    <Chart
      key={metric}
      data={data && nutritionSeries(data, metric, period)}
      error={error}
      metric={metric}
      period={period}
    />
  );
}

function Chart({
  data,
  error,
  metric,
  period,
}: {
  data?: Series;
  error?: boolean;
  metric: Metric;
  period: Period;
}) {
  const [index, select] = useState<number | null>(null);
  if (error) return <p role="alert">記録を読み込めませんでした。</p>;
  if (!data) return <p role="status">読み込み中…</p>;
  const { points, count, eligible, achieved, difference, ratio } = data;
  const weight = metric === "weight";
  const unit = weight ? "kg" : units[metric];
  const point = index === null ? null : points[index];
  const value = point ? point.value : data.value;
  const range = short(points[0].first) + " 〜 " + short(points[points.length - 1].last);
  const grouped = !weight && (period === "半年" || period === "1年");
  const heading = point
    ? grouped
      ? short(point.first) + " 〜 " + short(point.last) + " · 1日平均"
      : new Date(point.first + "T12:00:00").toLocaleDateString("ja-JP", {
          year: "numeric",
          month: "long",
          day: "numeric",
          weekday: "short",
        })
    : weight
      ? "平均体重 · 実測日"
      : (grouped ? (period === "半年" ? "週別 · " : "月別 · ") : "") + "1日平均";
  const days = achieved + " / " + eligible + " 日";
  const format = (v: number | null, sign = false) =>
    number(v, metric, sign) + (v === null ? "" : " " + unit);
  const change = format(difference, true);
  const summary = point
    ? [
        ["期間全体の平均", format(data.value)],
        weight ? ["測定日数", count + " 日"] : ["目標達成日数", days],
      ]
    : weight
      ? [
          ["最初の実測値", format(data.initial)],
          ["期間中の変化", change],
        ]
      : [
          ["目標に対する摂取量", ratio === null ? "—" : number(ratio, "calories") + "%"],
          ["目標との差（1日平均）", change],
        ];
  const dash = <span className="inline-block w-5 border-t-2 border-dashed align-middle mr-1" />;
  return (
    <section className="mt-[15px] tabular-nums text-[var(--secondary)] text-sm">
      <div
        aria-live="polite"
        className={
          "h-[91px] flex flex-col justify-center " +
          (point ? "bg-[var(--soft)] rounded-[15px] px-3.5 text-[13px]" : "")
        }
      >
        <div className="flex justify-between">
          {heading}
          {!point && <span>{range}</span>}
        </div>
        <div className="flex justify-between items-center mt-1">
          <div className="text-[15px] font-semibold">
            <strong
              className={
                "text-[var(--ink)] leading-tight " + (point ? "text-[33px]" : "text-[39px]")
              }
            >
              {number(value, metric)}
            </strong>{" "}
            {unit}
          </div>
          {index === null ? (
            <strong className="text-[15px] text-[var(--action)]">
              {weight ? "測定" : "記録"} {count} 日
            </strong>
          ) : (
            <div className="flex text-[var(--action)] -mr-2">
              <button
                aria-label="前の値"
                className="grid place-items-center"
                disabled={index === 0}
                onClick={() => select(index - 1)}
              >
                <ChevronLeft size={21} />
              </button>
              <button
                aria-label="次の値"
                className="grid place-items-center"
                disabled={index === points.length - 1}
                onClick={() => select(index + 1)}
              >
                <ChevronRight size={21} />
              </button>
              <button
                aria-label="選択を閉じる"
                className="grid place-items-center"
                onClick={() => select(null)}
              >
                <X size={21} />
              </button>
            </div>
          )}
        </div>
      </div>
      <GraphPlot
        {...{ points, metric, period, index, select }}
        label={titles[metric] + "の推移"}
        description={heading + " " + format(value)}
      />
      <div className="flex flex-wrap items-center justify-between gap-1 min-h-[47px] border-b border-[var(--rule)] text-[13px] [&_strong]:text-[var(--action)]">
        {weight ? (
          point ? (
            <span>
              {!point.source
                ? "測定記録なし"
                : new Date(point.source + "T12:00:00").toLocaleDateString("ja-JP", {
                    month: "long",
                    day: "numeric",
                  }) + (point.source === point.first ? "の実測値" : "の体重を引き継ぎ")}
            </span>
          ) : (
            <>
              <span>
                <span className="inline-block size-2 rounded-full bg-[var(--action)] mr-2" />
                実測日
              </span>
              <span>{dash}前日の体重を引き継ぎ</span>
            </>
          )
        ) : !point ? (
          <>
            <span>
              {dash}
              {grouped ? "目標の平均" : "当時の目標"}
            </span>
            <strong>目標達成 {days}</strong>
          </>
        ) : grouped ? (
          <>
            <span>
              記録 {point.count} / {point.days} 日
            </span>
            <strong>
              達成 {point.achieved} / {point.eligible} 日
            </strong>
          </>
        ) : (
          <>
            <span>{point.goal === null ? "目標なし" : "当日の目標 " + format(point.goal)}</span>
            <strong>
              {point.value === null
                ? "未記録"
                : point.goal === null
                  ? "記録あり"
                  : point.status + " " + format(point.value - point.goal, true)}
            </strong>
          </>
        )}
      </div>
      <dl className="grid grid-cols-2 mt-6 text-[13px]">
        {summary.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="mt-2 text-[23px] leading-8 font-bold text-[var(--ink)]">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px]">
        {point
          ? points[0].first.replaceAll("-", "/") +
            " 〜 " +
            points[points.length - 1].last.replaceAll("-", "/")
          : weight
            ? "実際に測定した日のみ集計"
            : "達成の基準 · 目標の" + (metric === "calories" ? "90〜110%" : "100%以上")}
      </p>
    </section>
  );
}
