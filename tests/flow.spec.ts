import { test, expect } from "@playwright/test";
test("guide to plan, edit, offline reload, delete and restore", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const fits = async () =>
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("dialog")].every(
            (d) => d.scrollWidth <= d.clientWidth,
          ),
      ),
    ).toBe(true);
  await fits();
  await click("Explore vitamin C");
  await page.locator("dialog .row").filter({ hasText: "Apple" }).click();
  await fits();
  await page.getByLabel("Measure", { exact: true }).selectOption("small apple");
  await expect(page.locator("dialog")).toContainText("149 g");
  await page
    .getByLabel("Measure", { exact: true })
    .selectOption("medium apple");
  await page.getByLabel("Quantity", { exact: true }).fill("0.5");
  await expect(page.locator("dialog")).toContainText("91 g");
  await expect(page.locator("dialog")).toContainText("4.19 mg");
  await page.getByLabel("Measure", { exact: true }).selectOption("g");
  await expect(page.getByLabel("Quantity", { exact: true })).toHaveValue("91");
  await page.locator("dialog summary").click();
  await expect(page.locator("dialog")).toContainText("171688");
  await click("Add to week");
  const c = page.locator("tr").filter({ hasText: "Vitamin C" }).locator("td");
  await expect(c.nth(1)).toHaveText("4.19");
  await page.locator(".row").click();
  await page.getByLabel("Quantity", { exact: true }).fill("182");
  await click("Save changes");
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(c.nth(3)).toHaveText("8.37");
  await fits();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await click("My week");
  await expect(c.nth(2)).toHaveText("8.37");
  await click("My data");
  const downloaded = page.waitForEvent("download");
  await click("Export backup");
  const file = await (await downloaded).path();
  await click("Close");
  await page.locator(".row").click();
  page.once("dialog", (d) => d.accept());
  await click("Remove entry");
  await expect(page.locator(".row")).toHaveCount(0);
  await click("My data");
  const input = page.getByLabel("Backup file");
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("status")).toContainText("Invalid");
  await input.setInputFiles(file);
  await click("Replace plan");
  await expect(c.nth(2)).toHaveText("8.37");
});
test("find a local name and plan multiple days", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("akhrot");
  await page.locator(".row").click();
  await page.getByLabel("Quantity", { exact: true }).fill("14");
  await expect(page.locator("dialog")).toContainText("28.35 g");
  await page.getByText("Add to week").click();
  await page.locator(".week button[aria-pressed=false]").first().click();
  await page.getByText("Add food").click();
  await page.getByRole("dialog").getByRole("searchbox").fill("cinnamon");
  await page.locator("dialog .row").click();
  await page.getByLabel("Quantity", { exact: true }).fill("0.25");
  await expect(page.locator("dialog")).toContainText("0.65 g");
  await page.getByText("Add to week").click();
  const m = page.locator("tr").filter({ hasText: "Magnesium" }).locator("td");
  await expect(m.nth(1)).toHaveText("0.39");
  await expect(m.nth(2)).toHaveText("45.18");
});
test("guide filters, adult reference and preparation comparison", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Nutrient group").selectOption("Vitamin");
  await page.getByRole("searchbox").fill("scurvy");
  await page.locator(".card").click();
  const panel = page.getByRole("dialog");
  await panel.getByText("Cooking & preparation").click();
  await expect(
    panel.locator(".compare").getByText("17.64 mg", { exact: true }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Equal weight" }).click();
  await expect(panel.getByText("9.8 mg", { exact: true })).toBeVisible();
  await expect(panel.getByText("≈55% retained")).toBeVisible();
  await panel.getByLabel("Cooking method").selectOption("4");
  await expect(panel.getByText("≈85% retained")).toBeVisible();
  await panel.locator("summary").filter({ hasText: "Adult reference" }).click();
  await expect(panel.locator("tbody tr")).toHaveCount(4);
  await expect(panel.getByText(/Health Canada/)).toHaveAttribute(
    "href",
    /vitamins.html/,
  );
  await page.getByLabel("Close", { exact: true }).click();
  await page.getByLabel("Nutrient group").selectOption("Mineral");
  await page.getByRole("searchbox").fill("iodine");
  await page.locator(".card").filter({ hasText: "Iodine" }).first().click();
  await expect(panel.getByText("Reference only")).toBeVisible();
  await expect(panel.locator(".row")).toHaveCount(0);
  await page.getByLabel("Close", { exact: true }).click();
  await page.locator(".coverage summary").click();
  await expect(page.locator(".coverage tbody tr")).toHaveCount(50);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("food and weekly totals use expanded USDA quantities", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("apple");
  await page.locator(".row").first().click();
  await page.getByText("All 39 measures").click();
  await expect(page.getByRole("dialog").locator(".values>div")).toHaveCount(39);
  await page.getByText("Add to week").click();
  await page.getByLabel("Nutrient group").selectOption("Other");
  await expect(
    page.locator("tr").filter({ hasText: "Energy" }).locator("td").nth(1),
  ).toHaveText("94.64");
});
