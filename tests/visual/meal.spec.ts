import { test, expect } from "../guest";
test("検索と分量選択・直接入力", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "食事を追加" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("とり");
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("meal-search.png");
  await search.fill("ご飯");
  await page
    .getByRole("button", { name: /ご飯（白米）/ })
    .first()
    .click();
  await expect(page).toHaveScreenshot("meal-amount.png");
  await page.getByRole("button", { name: "戻る" }).click();
  await page.getByRole("tab", { name: "直接入力" }).click();
  await page.getByPlaceholder("食材名").fill("オーツミルク");
  await page.getByText("100ml", { exact: true }).click();
  await page.getByPlaceholder("カロリー").fill("46");
  await page.getByPlaceholder("タンパク質").fill("1.2");
  await page.getByRole("spinbutton", { name: /今回の分量/ }).fill("200");
  await page.getByRole("spinbutton", { name: /今回の分量/ }).blur();
  await expect(page).toHaveScreenshot("meal-direct.png");
});
