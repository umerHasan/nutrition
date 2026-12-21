import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function setup(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00"));
  await page.goto("/");
  await page.getByRole("searchbox").fill("apple");
  await page.locator(".row").first().click();
  await button(page, "Add to week").click();
  await expect(page.locator(".mealblock")).toHaveCount(1);
}
test("confirm half an apple, review contributions, history and separate complete days", async ({
  page,
}) => {
  await setup(page);
  await button(page, "Log eaten").click();
  await page.getByLabel("Quantity", { exact: true }).fill("0.5");
  await button(page, "Save eaten").click();
  await expect(page.locator(".mealblock")).toContainText("0.5 medium apples");
  await page.getByLabel("Chart nutrient").selectOption("vitc");
  await expect(page.locator(".daycompare")).toContainText(
    "Planned 8.37 · Eaten 4.19 mg",
  );
  await page.locator(".insights summary").click();
  await expect(page.locator(".contrib")).toContainText("4.19 mg");
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await button(page, "Planned").click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await button(page, "Edit eaten").click();
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await button(page, "Save changes").click();
  await expect(page.locator(".mealblock")).toHaveCount(1);
  await expect(page.locator(".daycompare")).toContainText("Eaten 16.74 mg");
  await button(page, "Undo").click();
  await expect(page.locator(".daycompare")).toContainText("Eaten 4.19 mg");
  await button(page, "Redo").click();
  await expect(page.locator(".daycompare")).toContainText("Eaten 16.74 mg");
  await page.reload();
  await button(page, "My week").click();
  await button(page, "Next week").click();
  await button(page, "History").click();
  await page.locator(".historylist button").first().click();
  await button(page, "Eaten").click();
  await expect(page.locator(".mealblock")).toContainText("2 medium apples");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("repeat selected weekdays, change future portions, skip and copy", async ({
  page,
}) => {
  await setup(page);
  await button(page, "Repeat").click();
  await page.locator(".pills").getByLabel("Wed").click();
  await button(page, "Save repeats").click();
  await expect(page.locator(".mealblock")).toContainText("Repeats");
  await page.locator(".week button").nth(2).click();
  await page.locator(".mealblock .row").click();
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page.getByLabel("Apply changes to").selectOption("future");
  await button(page, "Save changes").click();
  await expect(page.locator(".mealblock")).toContainText("2 medium apples");
  await button(page, "Next week").click();
  await expect(page.locator(".mealblock")).toContainText("2 medium apples");
  await button(page, "Skip").click();
  await expect(button(page, "Unskip")).toBeVisible();
  await button(page, "Copy").click();
  await button(page, "Week").click();
  await button(page, "Apply copy").click();
  await expect(page.locator(".mealblock")).toContainText("2 medium apples");
  await expect(button(page, "Skip")).toBeVisible();
  await button(page, "Undo").click();
  await expect(button(page, "Unskip")).toBeVisible();
});
test("preview swap before committing then undo and redo", async ({ page }) => {
  await setup(page);
  await button(page, "Swap").click();
  await page.locator(".reference").getByRole("searchbox").fill("banana");
  await page.locator(".reference .row").first().click();
  await expect(page.locator(".swapbox")).toContainText("94.64");
  await expect(page.locator(".swapbox")).toContainText("105.02");
  await button(page, "Apply swap").click();
  await expect(page.locator(".mealblock")).toContainText("Banana");
  await button(page, "Undo").click();
  await expect(page.locator(".mealblock")).toContainText("Apple");
  await button(page, "Redo").click();
  await expect(page.locator(".mealblock")).toContainText("Banana");
});
test("restore linked portions, repeating dates and independent completion from backup", async ({
  page,
}) => {
  await setup(page);
  await button(page, "Repeat").click();
  await button(page, "Save repeats").click();
  await button(page, "Log eaten").click();
  await button(page, "Save eaten").click();
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await button(page, "My data").click();
  const pending = page.waitForEvent("download");
  await button(page, "Export backup").click();
  const file = await (await pending).path();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await button(page, "My data").click();
  await page.getByLabel("Backup file").setInputFiles(file);
  await button(page, "Replace plan").click();
  await expect(button(page, "Edit eaten")).toBeVisible();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await button(page, "Eaten").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await button(page, "Next week").click();
  await expect(page.locator(".mealblock")).toHaveCount(0);
  await button(page, "Planned").click();
  await expect(page.locator(".mealblock")).toContainText("Repeats");
});
