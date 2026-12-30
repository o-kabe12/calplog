import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Home } from "../src/features/home/Home";
import type { SavedEntry } from "../src/features/records/entries";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("../src/features/auth/AuthProvider", () => ({
  useAuth: () => ({ today: { day: "2026-12-30" }, busy: false }),
}));
afterEach(cleanup);
const add = () => true;
const row: SavedEntry = {
  date: "2026-12-30",
  id: "a",
  name: "ご飯",
  quantity: 150,
  unit: "g",
  calories: 234,
  protein: 3.75,
};
const member = {
  add,
  data: [row],
  error: false,
  isLoading: false,
  failed: false,
  goals: { calories: 468, protein: null },
  weight: { date: "2026-12-29", kg: 65 },
};
it("ログイン後に3タブと直近の体重を表示し、目標がある項目だけを比較する", () => {
  const { rerender } = render(<Home rows={member.data} add={add} member={member} />);
  expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
    "ホーム",
    "記録",
    "マイページ",
  ]);
  expect(screen.getByText("前回 65 kg")).toBeTruthy();
  expect(screen.getAllByText(/%/)).toHaveLength(1);
  expect(screen.getByText("50%")).toBeTruthy();
  expect(screen.getByText("あと 234 kcal")).toBeTruthy();
  rerender(
    <Home
      rows={[row, { ...row, id: "b" }]}
      add={add}
      member={{ ...member, goals: { calories: 468, protein: 5 } }}
    />,
  );
  expect(screen.getByText("100%")).toBeTruthy();
  expect(screen.getByText("超過 2.5 g")).toBeTruthy();
  rerender(<Home rows={[]} add={add} member={{ ...member, goals: {} }} />);
  expect(screen.queryByText(/%/)).toBeNull();
  expect(screen.getByText("追加した食事は自動で保存されます。")).toBeTruthy();
});
