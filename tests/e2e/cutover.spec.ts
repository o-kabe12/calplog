import { test, expect } from "../guest";

test("旧版の日付キーだけを整理し、新版の当日入力と他の保存領域を維持する", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "食事を追加" }).click();
  await page.getByRole("button", { name: /ご飯/ }).first().click();
  await page.getByRole("button", { name: "追加する" }).click();
  await page.getByRole("button", { name: "完了" }).click();
  const guest = await page.evaluate(() => {
    localStorage.setItem("calplog_entries_2025-01-01", "legacy");
    localStorage.setItem("calplog_entries_2025-01-02", "legacy");
    localStorage.setItem("calplog_entries_2025-01-02_copy", "keep");
    localStorage.setItem("other-service", "keep");
    return localStorage.getItem("calplog:guest");
  });
  expect(guest).toBeTruthy();
  await page.reload();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toMatchObject(
    {
      "calplog:guest": guest,
      "calplog_entries_2025-01-02_copy": "keep",
      "other-service": "keep",
    },
  );
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => /^calplog_entries_\d{4}-\d{2}-\d{2}$/.test(k)),
    ),
  ).toEqual([]);
});
