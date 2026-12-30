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
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await page.getByRole("button", { name: "食事を追加" }).click();
  await page.getByRole("tab", { name: "直接入力" }).click();
  const name = page.getByRole("textbox", { name: "食材名" });
  await name.focus();
  for (const value of ["test", "120", "8.5"]) {
    await page.keyboard.type(value);
    await page.keyboard.press("Tab");
  }
  await expect(page.getByRole("button", { name: "追加する" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  const totals = page.getByRole("region", { name: "今日の合計" });
  await expect(totals).toContainText("120");
  await expect(totals).toContainText("8.5");
  await scan();
});

test("ログイン確認を取り消すと今日のゲスト入力が残る", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "食事を追加" }).click();
  await page.getByRole("spinbutton", { name: "分量", exact: true }).fill("180");
  await page.getByRole("button", { name: "追加する" }).click();
  await page.getByRole("button", { name: "完了" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Googleでログイン" }).click();
  await expect(page.getByRole("dialog")).toContainText("今日の1件はアカウントに引き継がれません");
  await page.getByRole("button", { name: "キャンセル" }).click();
  await expect(page.getByRole("listitem")).toContainText("180 g");
  await expect(page.getByRole("region", { name: "今日の合計" })).toContainText("281");
});

test("食材の検索、該当なし、分量の切り替え", async ({ page }) => {
  await page.goto("/");
  const portion = page.getByRole("spinbutton", { name: "分量", exact: true });
  await page.getByRole("button", { name: "食事を追加" }).click();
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

test("全件表示と午前0時のリセット", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T23:59:00+09:00") });
  await page.goto("/");
  await page.getByRole("button", { name: "食事を追加" }).click();
  for (let i = 0; i < 4; i++) {
    await page.getByRole("spinbutton", { name: "分量", exact: true }).fill("100");
    await page.getByRole("button", { name: "追加する" }).click();
  }
  await page.getByRole("button", { name: "完了" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("button", { name: "全4件を見る" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "今日の合計" })).toContainText("624");
  await page.clock.fastForward(61000);
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await expect(page.getByText("食べたものを追加しましょう")).toBeVisible();
});
