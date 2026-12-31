import type { PointerEvent } from "react";
import type { Metric, Point, Period } from "./graphData";

export function short(day: string) {
  return Number(day.slice(5, 7)) + "/" + Number(day.slice(-2));
}
export function number(value: number | null, metric: Metric, signed = false) {
  const digits = metric === "calories" ? 0 : 1;
  return value === null
    ? "—"
    : value.toLocaleString("ja-JP", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        signDisplay: signed ? "exceptZero" : "auto",
      });
}
function bounds(points: Point[], weight: boolean) {
  const values = points.flatMap((p) => [p.goal, p.value].filter((v) => v !== null));
  const max = Math.max(0, ...values);
  if (weight && max) {
    const min = Math.min(...values);
    const mid = Math.round((min + max) * 5) / 10;
    const half = Math.max(1, Math.ceil((max - min) * 6) / 10);
    return [Math.max(0, mid - half), mid + half];
  }
  const step = 10 ** Math.floor(Math.log10(max || 1));
  return [0, Math.ceil((max || 2) / step) * step];
}

type Props = {
  points: Point[];
  metric: Metric;
  period: Period;
  index: number | null;
  select: (i: number | null) => void;
  label: string;
  description: string;
};
export function GraphPlot({ points, metric, period, index, select, label, description }: Props) {
  const weight = metric === "weight";
  const [low, high] = bounds(points, weight);
  const n = points.length;
  const segments: { start: number; end: number; goal: number }[] = [];
  points.forEach(({ goal }, i) => {
    if (goal === null) return;
    const prev = segments.at(-1);
    if (prev?.goal === goal && prev.end === i) prev.end++;
    else segments.push({ start: i, end: i + 1, goal });
  });
  const x = (i: number) => ((i + 0.5) * 100) / n + "%";
  const y = (v: number) => ((high - v) * 134) / (high - low);
  const ticks = period === "1週間" ? 7 : period === "1年" ? 5 : 4;
  function pick(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    select(Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - rect.left) * n) / rect.width))));
  }
  return (
    <div className="mt-4 ml-[41px] mr-1 mb-10 text-[11px] text-[var(--secondary)]">
      <div
        role="slider"
        aria-label={label}
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={n}
        aria-valuenow={index === null ? 0 : index + 1}
        aria-valuetext={description}
        className="relative h-[134px] touch-pan-y select-none cursor-crosshair"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e);
        }}
        onKeyDown={(e) => {
          switch (e.key) {
            case "ArrowLeft":
            case "ArrowDown":
              select(Math.max(0, (index ?? n) - 1));
              break;
            case "ArrowRight":
            case "ArrowUp":
              select(Math.min(n - 1, (index ?? -1) + 1));
              break;
            case "Home":
              select(0);
              break;
            case "End":
              select(n - 1);
              break;
            case "Escape":
              select(null);
              break;
            default:
              return;
          }
          e.preventDefault();
        }}
      >
        {[high, (high + low) / 2, low].map((v, i) => (
          <span
            key={i}
            className="absolute whitespace-nowrap right-[calc(100%+7px)] -translate-y-1/2"
            style={{ top: i * 50 + "%" }}
          >
            {number(v, metric)}
          </span>
        ))}
        <svg width="100%" height="134" className="overflow-visible" aria-hidden>
          {[0, 67, 134].map((v) => (
            <line key={v} x2="100%" y1={v} y2={v} stroke="var(--rule)" />
          ))}
          {index !== null && (
            <line x1={x(index)} x2={x(index)} y2="134" stroke="var(--secondary)" />
          )}
          {points.map(({ value, source, first }, i) => {
            if (value === null) return null;
            if (!weight)
              return (
                <rect
                  key={i}
                  x={((i + 0.15) * 100) / n + "%"}
                  y={y(value)}
                  width={70 / n + "%"}
                  height={134 - y(value)}
                  rx="3"
                  fill="var(--action)"
                  opacity={index === null || index === i ? 1 : 0.36}
                />
              );
            const prev = points[i - 1];
            return (
              <g key={i} fill="var(--action)">
                {prev && prev.value !== null && (
                  <line
                    x1={x(i - 1)}
                    x2={x(i)}
                    y1={y(prev.value)}
                    y2={y(value)}
                    stroke="var(--action)"
                    strokeWidth={2}
                    strokeDasharray={
                      source === first && prev.source === prev.first ? undefined : "4 3"
                    }
                  />
                )}
                {source === first && <circle cx={x(i)} cy={y(value)} r={4} />}
              </g>
            );
          })}
          {segments.map(({ start, end, goal }) => (
            <line
              key={start}
              x1={(start * 100) / n + "%"}
              x2={(end * 100) / n + "%"}
              y1={y(goal)}
              y2={y(goal)}
              stroke="var(--secondary)"
              strokeDasharray="5 4"
              strokeWidth="1.5"
            />
          ))}
        </svg>
        {Array.from({ length: ticks }, (_, i) => {
          const pos = Math.round(((n - 1) * i) / (ticks - 1));
          const day = points[pos].first;
          const edge = i === 0 || i === ticks - 1;
          return (
            <span
              key={i}
              className="absolute top-[151px] whitespace-nowrap"
              style={{
                left: i === 0 ? 0 : i === ticks - 1 ? "100%" : x(pos),
                transform: "translateX(" + (i === 0 ? 0 : edge ? -100 : -50) + "%)",
              }}
            >
              {period === "1年"
                ? (edge ? day.slice(2, 4) + "年" : "") + Number(day.slice(5, 7)) + "月"
                : short(day)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
