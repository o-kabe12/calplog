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
  const name = page.getByRole("textbox", { name: /食材名/ });
  await name.focus();
  await page.keyboard.type("test");
  async function tabTo(target: import("@playwright/test").Locator) {
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      if (await target.evaluate((el) => el === document.activeElement)) return;
    }
    await expect(target).toBeFocused();
  }
  await tabTo(page.getByPlaceholder("カロリー"));
  await page.keyboard.type("120");
  await tabTo(page.getByPlaceholder("タンパク質"));
  await page.keyboard.type("8.5");
  await tabTo(page.getByRole("button", { name: "追加する" }));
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
  await page.getByRole("button", { name: /ご飯/ }).click();
  await page.getByRole("button", { name: "g", exact: true }).click();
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
  await page.getByRole("button", { name: /ご飯/ }).click();
  await portion.fill("1.5");
  await expect(page.getByText(/今回の分量.*225 g/)).toBeVisible();
  await expect(page.getByText("351 kcal")).toBeVisible();
  await page.getByRole("button", { name: "戻る" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("候補のない食材XYZ");
  await expect(page.getByText(/該当する食材がありません/)).toBeVisible();
  await page.getByRole("button", { name: "直接入力する" }).click();
  await expect(page.getByRole("textbox", { name: /食材名/ })).toHaveValue("候補のない食材XYZ");
  await page.getByRole("tab", { name: "食材を検索" }).click();
  await search.fill("なっとう");
  await page
    .getByRole("button", { name: /糸引き/ })
    .first()
    .click();
  await expect(portion).toHaveValue("1");
  await expect(page.getByText(/今回の分量.*45 g/)).toBeVisible();
  await expect(page.getByText("83 kcal")).toBeVisible();
});
test("全件表示と午前0時のリセット", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T23:59:00+09:00") });
  await page.goto("/");
  await page.getByRole("button", { name: "食事を追加" }).click();
  for (let i = 0; i < 4; i++) {
    await page.getByRole("button", { name: /ご飯.*分量を選ぶ/ }).click();
    await page.getByRole("button", { name: "g", exact: true }).click();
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
test("100ml基準で追加し、分量編集・削除確認・取消を反映する", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("食事を追加");
  await page.getByRole("tab", { name: "直接入力" }).click();
  await page.getByPlaceholder("食材名").fill("オーツミルク");
  await page.getByText("100ml", { exact: true }).click();
  await page.getByPlaceholder("カロリー").fill("46");
  await page.getByPlaceholder("タンパク質").fill("1.2");
  await page.getByRole("spinbutton", { name: /今回の分量/ }).fill("200");
  await page
    .getByPlaceholder("食材名")
    .dispatchEvent("keydown", { key: "Enter", isComposing: true, cancelable: true });
  await expect(page.getByRole("tab", { name: "直接入力" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByText(/92 kcal.*2.4 g/)).toBeVisible();
  await click("追加する");
  await click("完了");
  await page.getByRole("button", { name: /オーツミルク.*記録を編集/ }).click();
  await page.getByRole("spinbutton").fill("100");
  await click("変更を保存");
  await expect(page.getByRole("listitem")).toContainText("46 kcal");
  await page.getByRole("button", { name: /オーツミルク.*記録を編集/ }).click();
  await click("この記録を削除");
  await click("キャンセル");
  await click("この記録を削除");
  await click("削除する");
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await click("食事を追加");
  await page.getByRole("button", { name: /ご飯/ }).click();
  await page.getByRole("button", { name: "追加する" }).dblclick();
  await click("元に戻す");
  await click("完了");
  await page.reload();
  await expect(page.getByText("食べたものを追加しましょう")).toBeVisible();
});
test("基準重量と分量を記録単位で保持し、翌日に入力中のシートを閉じる", async ({
  page,
  context,
}) => {
  await page.clock.install({ time: new Date("2026-01-01T23:59:00+09:00") });
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await context.setOffline(true);
  await click("食事を追加");
  await page.getByRole("button", { name: /ご飯/ }).click();
  await click("変更");
  await click("180 g");
  await click("この重さを使う");
  await click("分量を増やす");
  await expect(page.getByText(/今回の分量.*270 g/)).toBeVisible();
  await click("追加する");
  await click("完了");
  await page.getByRole("button", { name: /ご飯.*記録を編集/ }).click();
  await expect(page.getByText(/今回の分量.*270 g/)).toBeVisible();
  await context.setOffline(false);
  await page.clock.fastForward(61000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(0);
});
test("キーボード相当の高さでも検索候補を選択でき、日本語変換で追加しない", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 420 });
  await page.goto("/");
  await page.getByRole("button", { name: "食事を追加" }).click();
  const input = page.getByRole("searchbox");
  await input.fill("とり");
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  const first = page.getByRole("button", { name: /鶏むね肉 皮なし・生/ }).first();
  await expect(first).toBeInViewport({ ratio: 0.9 });
  await first.click();
  await expect(page.getByText("分量を選ぶ", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "戻る" }).click();
  await page.getByRole("button", { name: "完了" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(0);
});
