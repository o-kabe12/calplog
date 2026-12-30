import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, it, expect, vi } from "vitest";
import { Manage } from "../src/features/library/Manage";
import { AddMeal } from "../src/features/home/AddMeal";
import { productItem, current, type Library } from "../src/features/library/model";
afterEach(cleanup);
const milk = { name: "オーツミルク", basis: "100ml" as const, calories: 46, protein: 1.2 };
const rice = {
  id: "food_01088",
  item: { name: "ご飯", unit: "杯" as const, quantity: 1, calories: 234, protein: 3.75 },
};
function setup() {
  const library: Library = {
    products: { my_1: milk },
    favorites: { my_1: productItem(milk) },
    history: [rice],
    toggle: vi.fn(() => true),
    store: vi.fn(() => true),
    error: false,
  };
  const user = userEvent.setup();
  const add = vi.fn(() => true);
  const open = async () => {
    render(
      <AddMeal
        library={library}
        historical
        trigger={<button>開く</button>}
        add={add}
        day="2026-12-30"
        weights={{ "01088_cup": 180 }}
      />,
    );
    await user.click(screen.getByText("開く"));
  };
  return { library, user, add, open };
}
it("4種の基準と変更後の基準重量を使う", () => {
  for (const [basis, unit, quantity] of [
    ["1個", "個", 1],
    ["1食", "食", 1],
    ["100g", "g", 100],
    ["100ml", "ml", 100],
  ] as const) {
    expect(productItem({ ...milk, basis })).toMatchObject({ unit, quantity });
  }
  expect(current(rice, { "01088_cup": 180 })).toMatchObject({ standard: 180, calories: 280.8 });
  expect(rice.item.calories).toBe(234);
});
it("履歴の表示量で追加し、お気に入りから分量調整する", async () => {
  const { open, user, add } = setup();
  await open();
  expect(screen.getByText(/180 g/)).toBeTruthy();
  await user.click(screen.getByLabelText("ご飯（白米）を追加"));
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({ standard: 180, calories: 280.8 }),
    expect.any(String),
    "add",
    { id: rice.id },
  );
  await user.click(screen.getByRole("tab", { name: "お気に入り" }));
  await user.click(screen.getByText(milk.name));
  const input = screen.getByRole("spinbutton");
  await user.clear(input);
  await user.type(input, "200");
  await user.click(screen.getByText("追加する"));
  expect(add).toHaveBeenLastCalledWith(
    expect.objectContaining({ calories: 92, protein: 2.4 }),
    expect.any(String),
    "add",
    { id: "my_1" },
  );
});
it("検索から登録商品と一般食材の星を操作する", async () => {
  const { open, user, library } = setup();
  await open();
  await user.click(screen.getByRole("tab", { name: "食材を検索" }));
  const input = screen.getByRole("searchbox");
  await user.type(input, "おーつ");
  await user.click(screen.getByLabelText("オーツミルクのお気に入り"));
  await user.clear(input);
  await user.click(screen.getByLabelText("ご飯（白米）のお気に入り"));
  expect(library.toggle).toHaveBeenCalledTimes(2);
});
it("管理画面から商品を編集・削除しても食事は追加しない", async () => {
  const { library, user } = setup();
  render(<Manage library={library} />);
  await user.click(screen.getByText(milk.name));
  await user.click(screen.getByText("変更を保存"));
  expect(library.store).toHaveBeenCalledWith("my_1", milk, true);
  await user.click(screen.getByText(milk.name));
  await user.click(screen.getByText("マイ食材から削除"));
  await user.click(screen.getByText("削除する"));
  expect(library.store).toHaveBeenLastCalledWith("my_1", null, false);
});
it("直接入力からマイ食材と星を別々に選び、栄養基準は摂取量と分ける", async () => {
  const { open, user, add } = setup();
  await open();
  await user.click(screen.getByRole("tab", { name: "直接入力" }));
  await user.type(screen.getByPlaceholderText("食材名"), milk.name);
  await user.click(screen.getByText("100ml"));
  await user.type(screen.getByPlaceholderText("カロリー"), "46");
  await user.type(screen.getByPlaceholderText("タンパク質"), "1.2");
  const qty = screen.getByLabelText(/今回の分量/);
  await user.clear(qty);
  await user.type(qty, "200");
  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByText("追加する"));
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({ quantity: 200, calories: 92, protein: 2.4 }),
    expect.any(String),
    "add",
    { id: expect.stringMatching(/^my_/), product: milk, favorite: false },
  );
});
it("専用画面の新規登録は明細を保存せず、星を付けられる", async () => {
  const { library, user } = setup();
  render(<Manage library={{ ...library, products: {} }} />);
  await user.click(screen.getByText("食材を登録"));
  await user.type(screen.getByPlaceholderText("食材名"), "バー");
  await user.click(screen.getByText("1個"));
  await user.type(screen.getByPlaceholderText("カロリー"), "180");
  await user.type(screen.getByPlaceholderText("タンパク質"), "15");
  await user.click(screen.getByLabelText("バーのお気に入り"));
  await user.click(screen.getByText("登録する"));
  expect(library.store).toHaveBeenCalledWith(
    expect.stringMatching(/^my_/),
    { name: "バー", basis: "1個", calories: 180, protein: 15 },
    true,
  );
});
