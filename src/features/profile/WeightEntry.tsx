import * as Dialog from "@radix-ui/react-dialog";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/controls";
import { useAuth } from "../auth/AuthProvider";
import { getClientDb } from "../../lib/firebase";
import { kgSchema, saveWeight, type Weight } from "./weight";
import { useWeight } from "./useWeight";

export function DayWeight({ uid, day }: { uid: string; day: string }) {
  const result = useWeight(uid, day);
  if (result?.error) return <p role="alert">体重を読み込めませんでした。</p>;
  return <WeightEntry detail day={day} weight={result?.weight} loading={!result} />;
}
function dateLabel(day: string, weekday = false) {
  return new Date(day + "T12:00:00").toLocaleDateString("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: weekday ? "short" : undefined,
  });
}
export function WeightEntry({
  day,
  weight,
  loading,
  detail,
}: {
  day: string;
  weight?: Weight;
  loading?: boolean;
  detail?: boolean;
}) {
  const { user, busy, sync } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const carried = weight && weight.date !== day;
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setError("");
        setOpen(value);
      }}
    >
      <Dialog.Trigger
        disabled={busy || loading}
        className={
          "flex w-full mt-6 items-center gap-2.5 bg-[var(--soft)] rounded-[14px] px-4 font-semibold " +
          (detail ? "min-h-[52px]! text-sm" : "min-h-[58px]! text-[15px]")
        }
      >
        <span
          aria-hidden
          className="size-[22px] bg-[var(--action)] [mask:url(/body-scale.svg)_center_no-repeat]"
        />
        <span className="shrink-0">体重</span>
        {detail && carried && (
          <span className="text-xs font-normal text-[var(--secondary)]">
            {dateLabel(weight.date)}から引き継ぎ
          </span>
        )}
        {detail ? (
          <span className="ml-auto shrink-0 text-base">
            {weight ? weight.kg + " kg" : loading ? "読み込み中…" : "未登録"}
          </span>
        ) : (
          <>
            <span className="ml-auto">
              {weight ? (
                carried ? (
                  "前回 " + weight.kg + " kg"
                ) : (
                  <>
                    <strong className="text-[19px]">{weight.kg}</strong> kg
                  </>
                )
              ) : loading ? (
                "読み込み中…"
              ) : (
                "未登録"
              )}
            </span>
            <ChevronRight size={18} aria-hidden className="text-[var(--secondary)]" />
          </>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="cp-backdrop" />
        <Dialog.Content
          className="cp-ui cp-modal text-center"
          data-kind="sheet"
          data-theme="system"
        >
          <Dialog.Title className="pt-3 text-[19px] font-bold">体重を記録</Dialog.Title>
          <Dialog.Description className="mt-10 text-[15px]">
            {dateLabel(day, true)}
          </Dialog.Description>
          <form
            className="pb-6"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = kgSchema.safeParse(Number(new FormData(e.currentTarget).get("kg")));
              if (!parsed.success) return setError(parsed.error.issues[0].message);
              if (!user || busy || !saveWeight(sync, getClientDb(), user.uid, day, parsed.data))
                return setError("体重を記録できませんでした。");
              setOpen(false);
            }}
          >
            <label className="mt-7 flex h-[90px] justify-center items-center rounded-2xl bg-[var(--field)] focus-within:ring-2 focus-within:ring-[var(--action)]">
              <input
                name="kg"
                aria-label="体重（kg）"
                defaultValue={weight?.kg}
                required
                inputMode="decimal"
                type="number"
                step="any"
                min="0"
                max="1000"
                placeholder="—"
                className="appearance-none [&::-webkit-inner-spin-button]:appearance-none w-[6ch] text-center text-[38px] font-bold outline-none!"
              />
              <span className="font-semibold text-lg">kg</span>
            </label>
            {error && (
              <p className="cp-error" role="alert">
                {error}
              </p>
            )}
            <div className="min-h-32 grid content-center text-[13px] text-[var(--secondary)]">
              {carried && <p>{dateLabel(weight.date)}の体重を引き継ぎ</p>}
              <p>最新の測定値はプロフィールにも反映されます。</p>
            </div>
            <Button className="w-full" type="submit" disabled={busy}>
              記録する
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
