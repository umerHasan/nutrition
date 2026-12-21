import { test, expect } from "@playwright/test";
test("save labels, flag daily overlaps, keep planned and taken separate", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Supplements", exact: true }).click();
  for (const name of ["Multi", "Mineral"]) {
    await page.getByText("New product", { exact: true }).click();
    await page.getByLabel("Product name").fill(name);
    await page.getByLabel("Magnesium (mg)").fill("200");
    if (name === "Multi") await page.getByText("Add ingredient").click();
    await page.getByText("Save product").click();
    await page.getByLabel("Units (tablet)").fill("1");
    await page.getByText("Add dose").click();
    await expect(page.locator(".suppanel")).toContainText(name);
    if (name === "Multi") await page.getByText("Open supplements").click();
  }
  await expect(page.locator(".warnings")).toContainText("overlap");
  await expect(page.locator(".warnings")).toContainText("400 mg");
  await expect(page.locator(".warnings")).toContainText("unknown amount");
  await page.reload();
  await expect(page.locator(".warnings")).toContainText("400 mg");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Eaten", exact: true }).click();
  await expect(page.locator(".warnings")).toHaveCount(0);
});
