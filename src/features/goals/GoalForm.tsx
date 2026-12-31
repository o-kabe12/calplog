import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Field } from "../../components/ui/controls";
import { goalSchema, labels, metrics, units, type Goals } from "./model";

export function GoalForm({
  goals,
  busy,
  save,
}: {
  goals: Goals;
  busy: boolean;
  save: (values: Goals) => boolean;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<Goals>({
    values: goals,
    resolver: zodResolver(goalSchema),
    resetOptions: { keepDirtyValues: true },
  });
  const current = useWatch({ control });
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-[var(--gutter)] pt-2 pb-12 flex flex-col">
      <header className="relative flex h-12 items-center justify-center">
        <Link
          href="/mypage"
          aria-label="マイページに戻る"
          className="absolute -left-3 p-3 text-[var(--action)]"
        >
          <ChevronLeft size={22} />
        </Link>
        <h1 className="text-[19px] font-bold">1日の目標</h1>
      </header>
      <p className="cp-muted mt-5">どちらか一方だけでも設定できます。</p>
      <form
        className="flex flex-col grow mt-11"
        noValidate
        onSubmit={handleSubmit((values) => {
          if (!save(values)) setError("root", { message: "目標を保存できませんでした。" });
        })}
      >
        {metrics.map((key) => (
          <div
            key={key}
            className="relative mb-11 [&_.cp-control]:border-0! [&_.cp-control]:min-h-[54px]! [&_.cp-control]:mt-4! [&_.cp-label]:text-base! [&_input]:text-lg!"
          >
            <Field
              label={labels[key]}
              unit={units[key]}
              inputMode="decimal"
              placeholder="未設定"
              error={errors[key]?.message}
              {...register(key, {
                setValueAs: (v) =>
                  v === "" || v == null
                    ? null
                    : /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)
                      ? Number(v)
                      : NaN,
              })}
            />
            {current[key] != null && (
              <button
                type="button"
                aria-label={labels[key] + "の目標を解除"}
                className="absolute right-0 -top-2.5 text-[var(--action)] text-sm font-medium"
                onClick={() => setValue(key, null, { shouldValidate: true, shouldDirty: true })}
              >
                解除
              </button>
            )}
          </div>
        ))}
        <Link
          href="/mypage/goals/suggestions"
          onClick={(event) => {
            if (
              isDirty &&
              !window.confirm("未保存の変更を破棄して、保存済みの目標と比較しますか？")
            )
              event.preventDefault();
          }}
          className="block rounded-2xl bg-[var(--soft)] px-5 py-5 mt-2 mb-7"
        >
          <span className="flex gap-2.5 items-center text-[15px] font-semibold text-[var(--action)]">
            <span
              aria-hidden
              className="size-[22px] bg-current [mask:url(/goal-suggestion.svg)_center_no-repeat]"
            />
            おすすめを確認
            <ChevronRight className="ml-auto" size={19} />
          </span>
          <span className="block text-[13px] mt-3 text-[var(--secondary)]">
            現在の目標と比べて選べます。
          </span>
        </Link>
        <div className="mt-auto pt-5">
          <p className="cp-muted leading-[26px]!">
            変更は今日から反映されます。
            <br />
            過去の記録や目標は変わりません。
          </p>
          {errors.root && <p role="alert">{errors.root.message}</p>}
          <Button type="submit" disabled={busy} className="w-full mt-16">
            目標を保存
          </Button>
        </div>
      </form>
    </main>
  );
}
