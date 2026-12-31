import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { countGoalDays, evaluateDay, emptyGoals } from "../src/features/goals/model";
import { GoalForm } from "../src/features/goals/GoalForm";
import { DailyTotals } from "../src/features/goals/DailyTotals";
afterEach(cleanup);
const goals = { calories: 2000, protein: 100 };
it.each([
  [1799.99, false],
  [1800, true],
  [1800.01, true],
  [2199.99, true],
  [2200, true],
  [2200.01, false],
] as const)("カロリーの両端を丸めずに判定 %s", (calories, expected) => {
  expect(evaluateDay({ calories, protein: 100 }, goals)).toBe(expected);
});
it.each([
  [99.99, false],
  [100, true],
  [100.01, true],
] as const)("タンパク質を丸めずに判定 %s", (protein, expected) => {
  expect(evaluateDay({ calories: 2000, protein }, goals)).toBe(expected);
});
it("未記録・目標なしを除外し、設定した項目だけを判定する", () => {
  expect(
    countGoalDays([
      { totals: null, goals },
      { totals: goals, goals: emptyGoals },
      { totals: { calories: 2000, protein: 0 }, goals: { calories: 2000 } },
      { totals: { calories: 5, protein: 100 }, goals: { protein: 100 } },
      { totals: { calories: 0, protein: 0 }, goals },
    ]),
  ).toEqual({ eligible: 3, achieved: 2 });
});
it("表示が丸められても微小な差と未達成を区別する", () => {
  render(<DailyTotals rows={[{ calories: 1800, protein: 99.99 }]} goals={goals} label="集計" />);
  expect(screen.getByText("目標未達成")).toBeTruthy();
  expect(screen.getByText("あと 0.1 g 未満")).toBeTruthy();
});
it("片方の解除で他方を保持し、両方の解除も保存できる", async () => {
  const save = vi.fn(() => true);
  render(<GoalForm goals={goals} busy={false} save={save} />);
  fireEvent.click(screen.getByLabelText("カロリーの目標を解除"));
  fireEvent.click(screen.getByText("目標を保存"));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ calories: null, protein: 100 }));
  fireEvent.click(screen.getByLabelText("タンパク質の目標を解除"));
  fireEvent.click(screen.getByText("目標を保存"));
  await waitFor(() => expect(save).toHaveBeenCalledWith(emptyGoals));
});
it("0や不正な文字は未設定扱いせず保存を止める", async () => {
  const save = vi.fn(() => true);
  render(<GoalForm goals={emptyGoals} busy={false} save={save} />);
  fireEvent.change(screen.getByLabelText(/カロリー（/), { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText(/タンパク質（/), { target: { value: "abc" } });
  fireEvent.click(screen.getByText("目標を保存"));
  await waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(2));
  expect(save).not.toHaveBeenCalled();
});
