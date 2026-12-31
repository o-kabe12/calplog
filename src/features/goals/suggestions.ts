import Decimal from "decimal.js";
import type { Profile } from "../profile/ProfileForm";
import { emptyGoals, metrics, type Goals } from "./model";

// MHLW 2025. See docs/goal-suggestions.md for scope and source tables.
type Reference = [number, number, number | null, number];
const reference: { through: number; male: Reference; female: Reference }[] = [
  { through: 14, male: [2300, 2600, 2900, 60], female: [2150, 2400, 2700, 55] },
  { through: 17, male: [2500, 2850, 3150, 65], female: [2050, 2300, 2550, 55] },
  { through: 29, male: [2250, 2600, 3000, 65], female: [1700, 1950, 2250, 50] },
  { through: 49, male: [2350, 2750, 3150, 65], female: [1750, 2050, 2350, 50] },
  { through: 64, male: [2250, 2650, 3000, 65], female: [1700, 1950, 2250, 50] },
  { through: 74, male: [2100, 2350, 2650, 60], female: [1650, 1850, 2050, 50] },
  { through: 120, male: [1850, 2250, null, 60], female: [1450, 1750, null, 50] },
];
const training = {
  lose: { factor: 1.2, confirm: "運動を取り入れて減量しています" },
  gain: { factor: 1.6, confirm: "増量のために筋力トレーニングを続けています" },
  recomposition: { factor: 1.6, confirm: "体づくりのために筋力トレーニングを続けています" },
  endurance: { factor: 1.4, confirm: "持久力を高める運動を続けています" },
};
export type Suggestion = { values: Goals; note: string; confirm?: string; missing?: boolean };
export function suggest(profile?: Profile, kg?: number, confirmed = false): Suggestion {
  const missing = {
    values: emptyGoals,
    note: "プロフィールと体重を登録すると、目標の目安を確認できます。",
    missing: true,
  };
  if (!profile) return missing;
  const { age, sex, purpose, height, activity } = profile;
  if (age < 12) return { values: emptyGoals, note: "12歳未満の方には自動提案を行いません。" };
  const band = reference.find((row) => row.through >= age);
  const index = (["low", "moderate", "high"] as const).indexOf(activity);
  if (
    !Number.isInteger(age) ||
    !band ||
    index < 0 ||
    !["male", "female"].includes(sex) ||
    !Number.isFinite(height) ||
    height <= 0 ||
    height > 300 ||
    !kg ||
    !Number.isFinite(kg) ||
    kg <= 0 ||
    kg > 1000
  )
    return missing;
  const row = band[sex];
  const values = { calories: row[index], protein: row[3] };
  if (age < 18)
    return {
      values,
      note: "成長と健康維持のための年齢別の参考値です。食事量の上限ではありません。",
    };
  if (purpose === "bodybuilding")
    return {
      values: emptyGoals,
      note: "大会調整には個別の計画が必要です。スポーツ栄養の専門家と決めた目標を手動で設定してください。",
    };
  const bmi = new Decimal(kg).div(new Decimal(height).div(100).pow(2));
  const lower = age < 50 ? 18.5 : age < 65 ? 20 : 21.5;
  if (purpose === "lose" ? bmi.lt(25) || bmi.gt(35) : bmi.lt(lower) || bmi.gt(24.9))
    return {
      values: emptyGoals,
      note: "現在の身長と体重は、この計算の対象範囲外です。専門家に相談のうえ手動で設定してください。",
    };
  if (purpose === "maintain")
    return {
      values,
      note:
        values.calories === null
          ? "この年齢・活動量ではカロリーの基準値がないため、タンパク質のみ提案します。"
          : "年齢・性別・活動量に応じた維持の目安です。",
    };
  if (!Object.hasOwn(training, purpose)) return missing;
  const { factor, confirm } = training[purpose];
  return {
    confirm,
    values: confirmed
      ? { calories: null, protein: new Decimal(kg).times(factor).round().toNumber() }
      : emptyGoals,
    note:
      "タンパク質は体重1 kgあたり" +
      factor +
      " gで計算します。カロリーは運動内容に応じて手動で設定してください。",
  };
}

export function applySelection(current: Goals, values: Goals, selected: (keyof Goals)[]) {
  const next = { ...current };
  let changed = false;
  for (const key of metrics) {
    const value = values[key];
    if (selected.includes(key) && value !== null && value !== current[key]) {
      next[key] = value;
      changed = true;
    }
  }
  return changed ? next : null;
}
