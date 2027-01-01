import { test, expect } from "@playwright/test";
test("本人確認と最終確認の中止、削除失敗、再試行、ゲストへの復帰", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const verify = button("Googleで本人確認に進む");
  const remove = button("アカウントとデータを削除");
  let requests = 0;
  await page.route("**/api/account", (route) =>
    ++requests === 1 ? route.fulfill({ status: 503 }) : route.continue(),
  );
  await page.goto("/mypage/delete");
  await expect(page.getByText("delete@example.com")).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("cancel-popup", "yes"));
  await verify.click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "本人確認が完了しませんでした",
  );
  await page.evaluate(() => sessionStorage.removeItem("cancel-popup"));
  await verify.click();
  await button("キャンセル").click();
  expect(requests).toBe(0);
  await verify.click();
  await remove.click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "削除の完了を確認できませんでした",
  );
  await page.evaluate(() => {
    localStorage.setItem("calplog:guest", "demo");
    localStorage.setItem("calplog_entries_2024-01-01", "demo");
    localStorage.setItem("other", "keep");
  });
  await verify.click();
  const response = page.waitForResponse((r) => r.url().endsWith("/api/account"));
  await remove.click();
  expect((await response).status()).toBe(204);
  await expect(page.getByText("削除が完了しました")).toBeVisible();
  expect(
    await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("calplog"))),
  ).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("other"))).toBe("keep");
  await button("ホームに戻る").click();
  await expect(button("Googleでログイン")).toBeVisible();
  expect(requests).toBe(2);
});
