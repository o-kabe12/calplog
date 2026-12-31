import { test, expect } from "@playwright/test";

test("ガイドの一覧・詳細・各機能を行き来し、ログアウト後も同じ利用者の食事を表示する", async ({
  page,
}) => {
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/mypage");
  await link("アカウントとデータを削除").click();
  await expect(page.getByText("削除後は元に戻せません。")).toBeVisible();
  await page.goBack();
  await link("使い方ガイド").click();
  await page.getByRole("link", { name: /食事を追加する/ }).click();
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await link("食事を追加してみる").click();
  await expect(page.getByRole("searchbox", { name: "食材名を入力" })).toBeVisible();
  await page.goBack();
  await link("使い方ガイド").click();
  for (const [title, action, url] of [
    ["いつもの食事をまとめる", "マイメニューを開く", "/mypage/menus"],
    ["過去の記録を直す", "カレンダーを開く", "/records"],
    ["目標を設定する", "マイページを開く", "/mypage"],
    ["記録を残す・削除する", "マイページを開く", "/mypage"],
  ]) {
    await link(title).click();
    await link(action).click();
    await expect(page).toHaveURL(url);
    await page.goBack();
    await link("使い方ガイド").click();
  }
  await link("体重を記録する").click();
  await link("体重グラフを見る").click();
  await expect(button("体重")).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await link("使い方ガイド").click();
  await link("商品を直接入力する").click();
  await link("直接入力を試す").click();
  await expect(page.getByRole("tab", { name: "直接入力" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("textbox", { name: /食材名/ }).fill("テストおにぎり");
  await page.getByPlaceholder("カロリー").fill("200");
  await page.getByPlaceholder("タンパク質").fill("5");
  await button("追加する").click();
  await button("完了").click();
  await expect(page.getByText("テストおにぎり")).toBeVisible();
  await link("マイページ").click();
  await button("ログアウト").click();
  await button("キャンセル").click();
  await button("ログアウト").click();
  await page.getByRole("dialog").getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByText("テストおにぎり")).toHaveCount(0);
  await button("Googleでログイン").click();
  await expect(page.getByText("テストおにぎり")).toBeVisible();
});
