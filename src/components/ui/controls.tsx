"use client";
import { useId, type ComponentProps, type ReactNode } from "react";
import { Star } from "lucide-react";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import "./theme.css";

export function Button({
  tone = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { tone?: "primary" | "soft" | "text" | "danger" }) {
  return <button type="button" data-tone={tone} className={`cp-button ${className}`} {...props} />;
}

export function Field({
  label,
  unit,
  error,
  icon,
  id,
  ...props
}: ComponentProps<"input"> & { label: string; unit?: string; error?: string; icon?: ReactNode }) {
  const generated = useId();
  const inputId = id ?? generated;
  const messageId = inputId + "-error";
  return (
    <div className="min-w-0">
      <label className="cp-label" htmlFor={inputId}>
        {label}
        {unit && <span className="sr-only">（{unit}）</span>}
      </label>
      <div className="cp-control">
        {icon}
        <input
          {...props}
          id={inputId}
          aria-invalid={!!error}
          aria-describedby={error ? messageId : props["aria-describedby"]}
        />
        {unit && (
          <span className="shrink-0 whitespace-nowrap text-sm" aria-hidden="true">
            {unit}
          </span>
        )}
      </div>
      {error && (
        <span role="alert" className="cp-error" id={messageId}>
          {error}
        </span>
      )}
    </div>
  );
}

export function FavoriteButton({
  name,
  selected,
  onChange,
}: {
  name: string;
  selected: boolean;
  onChange: (selected: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="grid place-items-center"
      aria-label={name + "のお気に入り"}
      aria-pressed={selected}
      onClick={() => onChange(!selected)}
    >
      <Star
        aria-hidden="true"
        fill={selected ? "#ffce32" : "none"}
        stroke={selected ? "light-dark(#896300, #ffce32)" : "var(--secondary)"}
      />
    </button>
  );
}
export function PortionBasis({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <span id={id} className="cp-label mb-2">
        栄養成分の基準
      </span>
      <ToggleGroup.Root
        aria-labelledby={id}
        type="single"
        className="cp-options"
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        {["1個", "1食", "100g", "100ml"].map((option) => (
          <ToggleGroup.Item key={option} value={option}>
            {option}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
export function FoodRow({
  name,
  detail,
  children,
}: {
  name: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div className="cp-row">
      <div className="min-w-0 flex-1">
        <strong>{name}</strong>
        <div className="cp-muted">{detail}</div>
      </div>
      {children}
    </div>
  );
}

export function Nutrient({
  label,
  value,
  unit,
  percent,
  difference,
}: {
  label: string;
  value: string;
  unit: "kcal" | "g";
  percent?: number;
  difference?: ReactNode;
}) {
  return (
    <div>
      <p className="cp-muted">{label}</p>
      <strong className="text-[clamp(2rem,11.5vw,45px)] tracking-[-0.045em]">{value}</strong>{" "}
      <span className="cp-muted">{unit}</span>
      {percent !== undefined && (
        <>
          <div aria-hidden="true" className="my-2 h-[5px] rounded-full bg-[var(--rule)]">
            <div
              className="h-full rounded-full bg-[var(--action)]"
              style={{ width: Math.min(100, Math.max(0, percent)) + "%" }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-1 text-[var(--action)]">
            <span className="text-sm font-bold">{percent}%</span>
            {difference && <span className="text-[13px] font-medium">{difference}</span>}
          </div>
        </>
      )}
    </div>
  );
}
