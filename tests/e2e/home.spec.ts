import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../guest";

test("ゲストがキーボードで計算でき、ホームにアクセシビリティ違反がない", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "CalPlog" })).toBeVisible();
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.map(({ id, nodes }) => [id, nodes.map((n) => [n.target, n.failureSummary])]),
    ).toEqual([]);
  };
  await scan();
  const name = page.getByRole("textbox", { name: "食材名" });
  await name.focus();
  await page.keyboard.type("test");
  for (const [label, value] of [
    ["カロリー", "120"],
    ["たんぱく質", "8.5"],
  ]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("spinbutton", { name: label })).toBeFocused();
    await page.keyboard.type(value);
  }
  for (const label of ["自由入力1行目を削除", "＋ 自由入力欄を追加", "出力"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: label })).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(page.getByText("120 kcal", { exact: true })).toBeVisible();
  await expect(page.getByText("8.5 g", { exact: true })).toBeVisible();
  await scan();
});

test("ログイン確認を取り消すと今日のゲスト入力が残る", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("食材名", { exact: true }).fill("テスト食材");
  await page.getByRole("link", { name: "ログイン", exact: true }).click();
  const confirmation = page.waitForEvent("dialog");
  const click = page.getByRole("button", { name: "Googleでログイン" }).click();
  const dialog = await confirmation;
  const message = dialog.message();
  await dialog.dismiss();
  await click;
  expect(message).toContain("引き継がれません");
  await page.goBack();
  await expect(page.getByPlaceholder("食材名", { exact: true })).toHaveValue("テスト食材");
});

test("食材の検索、該当なし、分量の切り替え", async ({ page }) => {
  await page.goto("/");
  const portion = page.getByRole("spinbutton", { name: "分量", exact: true });
  await portion.fill("180");
  await page.getByRole("button", { name: "出力", exact: true }).click();
  await expect(page.getByText("281 kcal", { exact: true })).toBeVisible();
  const unit = page.getByRole("combobox", { name: "単位" });
  await unit.selectOption("杯");
  await portion.fill("1.5");
  await expect(page.getByText(/225 g.*351 kcal/)).toBeVisible();
  await page.getByRole("button", { name: /食材を検索/ }).click();
  const search = page.getByRole("searchbox");
  await search.fill("候補のない食材XYZ");
  await expect(page.getByText(/該当する食材がありません/)).toBeVisible();
  await search.fill("なっとう");
  await page
    .getByRole("button", { name: /糸引き/ })
    .first()
    .click();
  await expect(portion).toHaveValue("");
  await unit.selectOption("パック");
  await portion.fill("1");
  await expect(page.getByText(/45 g.*83 kcal/)).toBeVisible();
});
