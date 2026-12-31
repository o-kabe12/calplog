import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Comparison } from "../src/features/goals/Comparison";
import { applySelection, suggest } from "../src/features/goals/suggestions";
import { emptyGoals } from "../src/features/goals/model";
import type { Profile } from "../src/features/profile/ProfileForm";
afterEach(cleanup);
const profile: Profile = {
  age: 28,
  sex: "male",
  height: 172,
  bodyFat: null,
  activity: "moderate",
  purpose: "maintain",
};
const current = { calories: 2200, protein: 140 };

it.each([
  [11, null, null],
  [12, 2600, 60],
  [14, 2600, 60],
  [15, 2850, 65],
  [17, 2850, 65],
  [18, 2600, 65],
  [30, 2750, 65],
  [50, 2650, 65],
  [65, 2350, 60],
  [75, 2250, 60],
] as const)("年齢別の基準 %s歳", (age, calories, protein) => {
  expect(suggest({ ...profile, age }, 70).values).toEqual({ calories, protein });
});
it("成長期は競技設定が残っていても成人用の計算を使わない", () => {
  expect(
    suggest({ ...profile, age: 17, purpose: "lose", sex: "female", activity: "high" }, 70, true)
      .values,
  ).toEqual({ calories: 2550, protein: 55 });
});
it("75歳以上の高活動量はカロリーを補完しない", () => {
  expect(suggest({ ...profile, age: 75, sex: "female", activity: "high" }, 70).values).toEqual({
    calories: null,
    protein: 50,
  });
});
it("入力不足、対象範囲外、大会調整では数値を生成しない", () => {
  for (const result of [
    suggest(),
    suggest(profile),
    suggest(profile, NaN),
    suggest({ ...profile, height: 0 }, 70),
    suggest({ ...profile, purpose: "bodybuilding" }, 70, true),
    suggest({ ...profile, purpose: "lose" }, 70, true),
    suggest(profile, 40),
  ])
    expect(result.values).toEqual(emptyGoals);
});
it.each([
  ["gain", 70, 112],
  ["recomposition", 70.6, 113],
  ["endurance", 70, 98],
  ["lose", 80, 96],
] as const)("運動の条件を確認した場合のみ体重から計算 %s", (purpose, kg, protein) => {
  const input = { ...profile, purpose };
  expect(suggest(input, kg).values).toEqual(emptyGoals);
  expect(suggest(input, kg, true).values).toEqual({ calories: null, protein });
  expect(suggest({ ...input, bodyFat: 15 }, kg, true).values).toEqual({ calories: null, protein });
});
it("未選択・設定済み・対象外の項目を上書きしない", () => {
  expect(applySelection(current, emptyGoals, ["calories"])).toBeNull();
  expect(applySelection(current, current, ["calories"])).toBeNull();
  expect(applySelection(current, { calories: null, protein: 65 }, ["protein"])).toEqual({
    calories: 2200,
    protein: 65,
  });
});
it("確認だけでは保存せず、最新の入力値と目標に変わったら再選択を求める", () => {
  const save = vi.fn(() => true);
  const form = (kg: number, protein = 140) => (
    <Comparison
      profile={profile}
      kg={kg}
      current={{ ...current, protein }}
      busy={false}
      save={save}
    />
  );
  const { rerender } = render(form(70));
  const apply = () =>
    screen.getByRole("button", { name: "選択した目標を反映" }) as HTMLButtonElement;
  expect(apply().disabled).toBe(true);
  fireEvent.click(screen.getByText("カロリー"));
  expect(apply().disabled).toBe(false);
  rerender(form(71));
  expect(apply().disabled).toBe(true);
  fireEvent.click(screen.getByText("カロリー"));
  rerender(form(71, 120));
  expect(apply().disabled).toBe(true);
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("カロリー"));
  fireEvent.click(apply());
  expect(save).toHaveBeenCalledWith({ calories: 2600, protein: 120 });
});
