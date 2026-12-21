import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

test("portable app works from disk without requests or network access", async ({
  page,
  context,
}) => {
  const remote: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url());
  });
  await context.setOffline(true);
  await page.goto(
    pathToFileURL(resolve("Nourish.html")).href + "#/food/171688",
  );
  await expect(page.locator("main h1")).toHaveText("Apple");
  await page.getByRole("button", { name: "Add to week" }).click();
  await expect(page.locator(".mealblock")).toContainText("182 g");
  await page.reload();
  await expect(page.locator(".mealblock")).toContainText("182 g");
  await page.getByText("Open supplements").click();
  await page.locator('a[href="#/guide/Magnesium"]').click();
  await expect(page.locator("main h1")).toHaveText("Magnesium");
  expect(remote).toEqual([]);
});
