import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button, Field } from "../../components/ui/controls";
import { kgSchema } from "./weight";

const sex = { male: "男性", female: "女性" };
const activity = { low: "低い", moderate: "普通", high: "高い" };
const purposes = {
  maintain: "健康維持・体重維持",
  lose: "減量",
  gain: "筋肉をつけるための増量",
  recomposition: "ボディメイク",
  bodybuilding: "ボディビルの大会調整",
  endurance: "マラソン・持久力向上",
};
const schema = z.object({
  age: z
    .number({ error: "年齢を入力してください" })
    .int("整数で入力してください")
    .min(12, "プロフィールは12歳から設定できます")
    .max(120, "120歳以下で入力してください"),
  height: z
    .number({ error: "身長を入力してください" })
    .positive("0より大きい値を入力してください")
    .max(300, "300 cm 以下で入力してください"),
  kg: kgSchema,
  bodyFat: z
    .number({ error: "数値を入力してください" })
    .positive("0より大きい値を入力してください")
    .max(100, "100% 以下で入力してください")
    .nullable(),
  sex: z.enum(["male", "female"], { error: "性別を選択してください" }),
  activity: z.enum(["low", "moderate", "high"]),
  purpose: z.enum(["maintain", "lose", "gain", "recomposition", "bodybuilding", "endurance"]),
});
type Values = z.infer<typeof schema>;
export type Profile = Omit<Values, "kg">;

export function ProfileForm({
  profile,
  kg,
  busy,
  save,
  onReview,
}: {
  profile?: Profile;
  kg?: number;
  busy: boolean;
  onReview?: () => void;
  save: (data: Profile, changedWeight?: number) => boolean;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, dirtyFields },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { activity: "moderate", purpose: "maintain", bodyFat: null, ...profile, kg } as Values,
    resetOptions: { keepDirtyValues: true },
  });
  const age = useWatch({ control, name: "age" });
  const minor = age > 0 && age < 18;
  const options = { sex, activity, purpose: minor ? { maintain: "健康維持・成長" } : purposes };
  const numeric = { type: "number", step: "any", inputMode: "decimal" } as const;
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-[var(--gutter)] pt-2 pb-12">
      <header className="relative flex h-12 items-center justify-center">
        <Link
          href="/mypage"
          aria-label="マイページに戻る"
          className="absolute -left-3 p-3 text-[var(--action)]"
        >
          <ChevronLeft size={22} />
        </Link>
        <h1 className="text-[19px] font-bold">プロフィール</h1>
      </header>
      <p className="text-[13px] text-[var(--secondary)] mt-4">
        目標のおすすめに使用します。入力は任意です。
      </p>
      <form
        noValidate
        onSubmit={handleSubmit(({ kg: value, ...data }, event) => {
          const next = { ...data, purpose: data.age < 18 ? ("maintain" as const) : data.purpose };
          if (save(next, dirtyFields.kg && value !== kg ? value : undefined)) {
            reset({ ...next, kg: value });
            if ((event?.nativeEvent as SubmitEvent)?.submitter?.getAttribute("value") === "review")
              onReview?.();
          } else setError("root", { message: "プロフィールを保存できませんでした。" });
        })}
      >
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 mt-8 [&_.cp-control]:border-0! [&_.cp-control]:min-h-[54px]! [&_input]:text-lg!">
          <Field
            label="年齢"
            unit="歳"
            type="number"
            inputMode="numeric"
            {...register("age", { valueAsNumber: true })}
            error={errors.age?.message}
          />
          <Field
            label="身長"
            unit="cm"
            {...numeric}
            {...register("height", { valueAsNumber: true })}
            error={errors.height?.message}
          />
          <Field
            label="体重"
            unit="kg"
            {...numeric}
            {...register("kg", { valueAsNumber: true })}
            error={errors.kg?.message}
          />
          <Field
            label="体脂肪率（任意）"
            unit="%"
            placeholder="未設定"
            {...numeric}
            {...register("bodyFat", {
              setValueAs: (v) => (v === "" || v == null ? null : Number(v)),
            })}
            error={errors.bodyFat?.message}
          />
        </div>
        <p className="mt-5 mb-4 text-[13px] text-[var(--secondary)]">
          体重には最新の測定値を反映します。
        </p>
        {(["sex", "activity", "purpose"] as const).map((key) => (
          <div key={key}>
            <label className="relative flex items-center gap-4 min-h-[60px] text-[15px] border-b border-[var(--rule)]">
              <span className="shrink-0">
                {{ sex: "性別", activity: "活動量", purpose: "目的" }[key]}
              </span>
              <select
                className="min-w-0 flex-1 appearance-none text-right pr-7 font-semibold h-14 truncate"
                {...register(key)}
              >
                {key === "sex" && <option value="">選択してください</option>}
                {Object.entries(options[key]).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronRight
                className="absolute right-0 pointer-events-none text-[var(--secondary)]"
                size={18}
              />
            </label>
            {errors[key] && (
              <p role="alert" className="cp-error">
                {errors[key].message}
              </p>
            )}
          </div>
        ))}
        <p className="mt-8 text-[13px] text-[var(--secondary)]">
          保存しても、目標は自動で変わりません。
        </p>
        {errors.root && (
          <p role="alert" className="cp-error">
            {errors.root.message}
          </p>
        )}
        <div className="mt-9 flex flex-col-reverse gap-3">
          <Button type="submit" className="w-full" disabled={busy}>
            プロフィールを保存
          </Button>
          {onReview && (
            <Button type="submit" value="review" tone="text" disabled={busy}>
              保存しておすすめを確認
            </Button>
          )}
        </div>
      </form>
    </main>
  );
}
