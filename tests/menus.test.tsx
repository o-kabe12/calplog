import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Selection } from "../src/features/menus/Parts";
import { ManageMenus } from "../src/features/menus/ManageMenus";
import { AddMeal } from "../src/features/home/AddMeal";
import { previousDay, prepareRows } from "../src/features/menus/storage";
import { localDay } from "../src/features/records/entries";

const day = localDay();
const rice = { name: "白米", unit: "g" as const, quantity: 150, calories: 234, protein: 3.75 };
const egg = { name: "ゆで卵", unit: "個" as const, quantity: 1, calories: 67, protein: 6.3 };
const menu = { id: "breakfast", name: "朝食", keys: ["a", "b"], items: [rice, egg] };
const library = {
  products: {},
  history: [],
  favorites: {},
  error: false,
  store: () => true,
  toggle: () => true,
};
const rows = prepareRows(previousDay(day), menu.items);
vi.mock("../src/features/menus/useMenus", () => ({ useMenus: () => ({ menus: [menu] }) }));
vi.mock("../src/features/records/useEntries", () => ({ useEntries: () => ({ data: rows }) }));
afterEach(cleanup);

it("月初・年初でも端末の暦で前日を取得する", () => {
  expect(previousDay("2024-03-01")).toBe("2024-02-29");
  expect(previousDay("2026-01-01")).toBe("2025-12-31");
});
it("前日が空の場合はコピー操作を出さない", () => {
  render(<Selection day={day} rows={[]} onNext={vi.fn()} copy />);
  expect(screen.getByText("前日の食事記録はありません。")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
it("重複を含む全件選択と解除、意図したコピーができる", async () => {
  const user = userEvent.setup();
  const submit = vi.fn();
  render(
    <Selection day={day} rows={rows} existing={prepareRows(day, [rice])} onNext={submit} copy />,
  );
  expect(screen.getByText("登録済み")).toBeTruthy();
  expect(screen.getByText(/もう1件/)).toBeTruthy();
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(2);
  await user.click(screen.getByText("選択を解除"));
  expect((screen.getByText("0件を今日にコピー") as HTMLButtonElement).disabled).toBe(true);
  await user.click(screen.getByText("すべて選択"));
  await user.click(screen.getByText("ゆで卵"));
  await user.click(screen.getByText("1件を今日にコピー"));
  expect(submit).toHaveBeenCalledWith([rows[0]]);
});
it("記録から選び、分量と合計を確認して保存できる", async () => {
  const user = userEvent.setup();
  const save = vi.fn(() => true);
  render(<ManageMenus uid="u" menus={[]} library={library} weights={{}} save={save} />);
  await user.click(screen.getByText("食事記録から作成"));
  await user.click(screen.getByText("白米"));
  await user.click(screen.getByText("1件の食材で次へ"));
  await user.type(screen.getByLabelText("メニュー名"), "朝食");
  await user.click(screen.getByText("白米"));
  await user.click(screen.getByLabelText("分量を増やす"));
  await user.click(screen.getByText("分量を変更"));
  expect(screen.getByText("250")).toBeTruthy();
  await user.click(screen.getByText("メニューを保存"));
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "朝食",
      items: [expect.objectContaining({ quantity: 160, protein: 4 })],
    }),
    false,
  );
});
it("＋で即時追加し、今回の変更や削除は保存したセットに影響しない", async () => {
  const user = userEvent.setup();
  const add = vi.fn(() => true);
  const group = vi.fn(() => prepareRows(day, menu.items));
  render(
    <AddMeal
      trigger={<button>開く</button>}
      day={day}
      add={add}
      library={library}
      groups={{ uid: "u", add: group }}
    />,
  );
  await user.click(screen.getByText("開く"));
  await user.click(screen.getByRole("tab", { name: "マイメニュー" }));
  await user.click(screen.getByLabelText("朝食を追加"));
  expect(group).toHaveBeenCalledExactlyOnceWith(menu.items);
  await user.click(screen.getByText("白米"));
  await user.click(screen.getByLabelText("分量を増やす"));
  await user.click(screen.getByRole("button", { name: "今回の分量を変更" }));
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({ quantity: 160 }),
    expect.any(String),
    "edit",
  );
  await user.click(screen.getByText("ゆで卵"));
  await user.click(screen.getByText("今回の食事から外す"));
  expect(add).toHaveBeenLastCalledWith(
    expect.objectContaining({ name: "ゆで卵" }),
    expect.any(String),
    "delete",
  );
  expect(menu.items).toHaveLength(2);
  expect(menu.items[0].quantity).toBe(150);
  expect(screen.getByRole("dialog")).toBeTruthy();
});
