import { useState } from "react";
import { FavoriteButton } from "../../components/ui/controls";
import type { Product } from "../library/model";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Decimal from "decimal.js";
import { Field, Button, PortionBasis } from "../../components/ui/controls";
import { displayTotals } from "../foods/calculate";
import type { Entry } from "../records/entries";
import { validEntry } from "./useToday";

const numeric = z
  .number({ error: "数値を入力してください" })
  .min(0, "0以上で入力してください")
  .max(100000, "100,000以下で入力してください");
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "食材名を入力してください")
    .max(160, "160文字以内で入力してください"),
  basis: z.enum(["1個", "1食", "100g", "100ml"]),
  calories: numeric,
  protein: numeric.max(10000, "10,000以下で入力してください"),
  quantity: numeric.positive("0より大きい数値を入力してください"),
});
type Values = z.infer<typeof schema>;
const units = { "1個": "個", "1食": "食", "100g": "g", "100ml": "ml" } as const;
function convert(v: Values, date: string): Entry {
  const factor = new Decimal(v.quantity).div(v.basis.startsWith("100") ? 100 : 1);
  return {
    date,
    name: v.name,
    unit: units[v.basis],
    quantity: v.quantity,
    calories: factor.times(v.calories).toNumber(),
    protein: factor.times(v.protein).toNumber(),
  };
}
export function Direct({
  day,
  name,
  save,
  member = false,
  manage,
}: {
  day: string;
  name: string;
  save?: (row: Entry, options?: { product?: Product; favorite: boolean }) => boolean;
  member?: boolean;
  manage?: { product?: Product; favorite: boolean; store: (p: Product, favorite: boolean) => void };
}) {
  const [favorite, setFavorite] = useState(manage?.favorite ?? false);
  const [remember, setRemember] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name, basis: "1食", quantity: 1, ...manage?.product },
  });
  const values = useWatch({ control });
  const checked = schema.safeParse(values);
  const row = checked.success ? convert(checked.data, day) : null;
  const result = row && validEntry(row) ? displayTotals(row) : null;
  return (
    <form
      className="grid gap-5 overflow-y-auto py-1"
      noValidate
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229))
          e.preventDefault();
      }}
      onSubmit={handleSubmit((v) => {
        const product = { name: v.name, basis: v.basis, calories: v.calories, protein: v.protein };
        if (manage) {
          manage.store(product, favorite);
          return;
        }
        if (
          result &&
          save?.(
            convert(v, day),
            member ? { product: remember ? product : undefined, favorite } : undefined,
          )
        )
          reset({ name: "", basis: "1食", quantity: 1, calories: NaN, protein: NaN });
      })}
    >
      {!manage && <p className="cp-muted">商品の栄養成分表示を見ながら入力できます。</p>}
      <Field
        label="食材名・商品名"
        placeholder="食材名"
        {...register("name")}
        error={errors.name?.message}
      />
      <Controller
        control={control}
        name="basis"
        render={({ field }) => (
          <PortionBasis
            value={field.value}
            onChange={(v) => {
              field.onChange(v);
              setValue("quantity", v.startsWith("100") ? 100 : 1);
            }}
          />
        )}
      />
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="カロリー"
          placeholder="カロリー"
          unit="kcal"
          inputMode="decimal"
          type="number"
          step="any"
          {...register("calories", { valueAsNumber: true })}
          error={errors.calories?.message}
        />
        <Field
          label="タンパク質"
          placeholder="タンパク質"
          unit="g"
          inputMode="decimal"
          type="number"
          step="any"
          {...register("protein", { valueAsNumber: true })}
          error={errors.protein?.message}
        />
      </div>
      {!manage && (
        <Field
          label="今回の分量"
          unit={units[values.basis ?? "1食"]}
          inputMode="decimal"
          type="number"
          step="any"
          {...register("quantity", { valueAsNumber: true })}
          error={errors.quantity?.message}
        />
      )}
      {member && (
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-[var(--action)]"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <span>
            マイ食材に登録<span className="block cp-muted">次回から名前で検索できます</span>
          </span>
        </label>
      )}
      {(member || manage) && (
        <div className="flex items-center gap-2">
          <FavoriteButton
            name={values.name || "この食材"}
            selected={favorite}
            onChange={setFavorite}
          />
          お気に入り
        </div>
      )}
      {manage ? (
        <p className="cp-muted">
          {manage.product ? "これまでの食事記録は変わりません。" : "今日の食事には追加されません。"}
        </p>
      ) : (
        <>
          <p className="text-center font-semibold" role="status">
            {result
              ? result.calories + " kcal　/　タンパク質 " + result.protein.toFixed(1) + " g"
              : row
                ? "換算後の値が大きすぎます"
                : "— kcal　/　タンパク質 — g"}
          </p>
        </>
      )}
      <Button type="submit" disabled={isSubmitting || (!!row && !result)}>
        {manage ? (manage.product ? "変更を保存" : "登録する") : "追加する"}
      </Button>
    </form>
  );
}
