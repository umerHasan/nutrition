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
          [...document.querySelectorAll(".reference")].every(
            (d) => d.scrollWidth <= d.clientWidth,
          ),
      ),
    ).toBe(true);
  await fits();
  await click("Explore vitamin C");
  await page
    .locator(".reference .row")
    .filter({ hasText: /^Apple/ })
    .click();
  await fits();
  await page.getByLabel("Measure", { exact: true }).selectOption("small apple");
  await expect(page.locator(".reference")).toContainText("149 g");
  await page
    .getByLabel("Measure", { exact: true })
    .selectOption("medium apple");
  await page.getByLabel("Quantity", { exact: true }).fill("0.5");
  await expect(page.locator(".reference")).toContainText("91 g");
  await expect(page.locator(".reference")).toContainText("4.19 mg");
  await page.getByLabel("Measure", { exact: true }).selectOption("g");
  await expect(page.getByLabel("Quantity", { exact: true })).toHaveValue("91");
  await page.locator(".reference summary").click();
  await expect(page.locator(".reference")).toContainText("171688");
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
  await click("Back");
  await page.locator(".row").click();
  await click("Remove entry");
  await click("Confirm");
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
  await expect(page.locator(".reference")).toContainText("28.35 g");
  await page.getByText("Add to week").click();
  await page.locator(".week button[aria-pressed=false]").first().click();
  await page.getByText("Add food").click();
  await page.locator(".reference").getByRole("searchbox").fill("cinnamon");
  await page.locator(".reference .row").click();
  await page.getByLabel("Quantity", { exact: true }).fill("0.25");
  await expect(page.locator(".reference")).toContainText("0.65 g");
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
  const panel = page.locator(".reference");
  await panel.getByRole("button", {name:"Cooking", exact:true}).click();
  await expect(panel.getByRole("heading",{name:"Cooking & preparation"})).toBeVisible();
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
  await page.getByLabel("Back", { exact: true }).click();
  await page.getByLabel("Nutrient group").selectOption("Mineral");
  await page.getByRole("searchbox").fill("iodine");
  await page.locator(".card").filter({ hasText: "Iodine" }).first().click();
  await expect(panel.getByText("Reference only")).toBeVisible();
  await expect(panel.locator(".row")).toHaveCount(0);
  await page.getByLabel("Back", { exact: true }).click();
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
  await expect(page.locator(".reference").locator(".values>div")).toHaveCount(39);
  await page.getByText("Add to week").click();
  await page.getByLabel("Nutrient group").selectOption("Other");
  await expect(
    page.locator("tr").filter({ hasText: "Energy" }).locator("td").nth(1),
  ).toHaveText("94.64");
});

test("compare local staples and select a food", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Foods 194/ }).click();
  const search = page.getByRole("searchbox");
  await search.fill("روٹی");
  await page.getByLabel("Compare Plain chapati", { exact: true }).click();
  await search.fill("chana");
  await page.getByLabel("Compare Boiled chickpeas").click();
  await page.getByRole("button", { name: "Compare (2/2)" }).click();
  const panel = page.locator(".reference");
  await expect(panel.getByText("68 g", { exact: true })).toBeVisible();
  await panel.getByLabel("Plain chapati quantity").fill("2");
  await expect(panel.getByText("136 g", { exact: true })).toBeVisible();
  await panel.getByText("Per 100 g").click();
  await expect(panel.getByText("100 g", { exact: true })).toHaveCount(2);
  await expect(
    panel.locator("tr").filter({ hasText: "Vitamin C" }).locator("td").nth(1),
  ).toHaveText("—");
  await panel.getByText("My portions").click();
  await panel.getByText("Open food").first().click();
  await expect(panel.getByLabel("Quantity", { exact: true })).toHaveValue("2");
  await page.getByText("Add to week").click();
  await expect(page.getByText(/Incomplete data/)).toBeVisible();
});
test("personal label, original portion history and backup restore", async ({
  page,
}) => {
  await page.goto("/");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: /Foods 194/ }).click();
  await btn("New food").click();
  const panel = page.locator(".reference");
  await panel.getByLabel("Food name").fill("My crackers");
  await panel.getByLabel("One serving").fill("packet");
  await panel.getByLabel("Serving weight (g)").fill("25");
  await panel.getByLabel("Protein (g)").fill("5");
  await panel.getByLabel("Sodium (mg)").fill("0");
  await btn("Save food").click();
  await btn("Add to week").click();
  const protein = page
    .locator("tr")
    .filter({ hasText: "Protein" })
    .locator("td")
    .nth(1);
  await expect(protein).toHaveText("5");
  await btn("Explore").click();
  await page.getByLabel("Food group").selectOption("My foods");
  await page.locator(".openfood").first().click();
  await btn("Edit food").click();
  await panel.getByLabel("Protein (g)").fill("9");
  await btn("Save food").click();
  await expect(panel.getByText("9 g", { exact: true })).toBeVisible();
  await btn("Back").click();
  await btn("My data").click();
  const down = page.waitForEvent("download");
  await btn("Export backup").click();
  const file = await (await down).path();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await btn("My data").click();
  await page.getByLabel("Backup file").setInputFiles(file);
  await btn("Replace plan").click();
  await expect(protein).toHaveText("5");
  await btn("Add food").click();
  await panel.getByRole("searchbox").fill("My crackers");
  await panel.locator(".row").click();
  await btn("Add to week").click();
  await expect(protein).toHaveText("14");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
