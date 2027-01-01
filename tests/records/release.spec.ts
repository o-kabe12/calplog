import { test, expect } from "@playwright/test";

test("定番の食事の一括追加、連続追加、目標変更とオフライン復帰", async ({ page, context }) => {
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  await page.goto("/");
  await button("食事を追加").click();
  await page.getByRole("tab", { name: "マイメニュー" }).click();
  await button("いつもの朝食を追加").click();
  await button("完了").click();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await button("食事を追加").click();
  await button("前日の食事をコピー").click();
  await expect(button(/件を今日にコピー/)).toBeVisible();
  await button("戻る").click();
  for (const name of ["バナナ", "ヨーグルト"]) {
    await page.getByRole("tab", { name: "直接入力" }).click();
    await page.getByRole("textbox", { name: /食材名/ }).fill(name);
    await page.getByPlaceholder("カロリー").fill("100");
    await page.getByPlaceholder("タンパク質").fill("3");
    await button("追加する").click();
    await expect(page.getByRole("tab", { name: "履歴" })).toHaveAttribute("aria-selected", "true");
  }
  await button("完了").click();
  await expect(button(/全4件/)).toBeVisible();
  await link("マイページ").click();
  await link("1日の目標を編集").click();
  await page.getByRole("textbox", { name: /カロリー/ }).fill("2050");
  await button("目標を保存").click();
  await expect(page.getByText("2,050")).toBeVisible();
  await link("ホーム").click();
  await button(/^体重/).click();
  await page.getByRole("spinbutton", { name: "体重（kg）" }).fill("65.2");
  await context.setOffline(true);
  try {
    await button("記録する").click();
    await expect(page.getByText(/同期待ちです/)).toBeVisible();
    await link("マイページ").click();
    await button("ログアウト").click();
    await page.getByRole("dialog").getByRole("button", { name: "ログアウト" }).click();
    await button("ログアウトを取り消す").click();
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByText("保存済み", { exact: true })).toBeVisible({ timeout: 12000 });
  await link("ホーム").click();
  await expect(page).toHaveURL("/");
  await page.reload();
  await expect(button(/^体重.*65\.2/)).toBeVisible();
  await expect(button(/全4件/)).toBeVisible();
});

test("ゲスト入力を保持し、ログイン失敗を読み上げ可能な形で知らせる", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("signed-out", "yes");
    sessionStorage.setItem("reject-login", "yes");
  });
  await page.goto("/");
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  await button("食事を追加").click();
  await button(/ご飯/).first().click();
  await button("追加する").click();
  await button("完了").click();
  await button("Googleでログイン").click();
  await page.getByRole("dialog").getByRole("button", { name: "ログインする" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "入力は残っています" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(1);
});
