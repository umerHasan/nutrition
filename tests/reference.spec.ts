import {test,expect} from "@playwright/test";

test("reference links survive reload and browser history",async({page})=>{
  await page.goto("/#/nutrient/vitc");
  await expect(page.locator("main h1")).toHaveText("Vitamin C");
  await page.locator(".row").filter({hasText:/^Apple/}).first().click();
  await expect(page).toHaveURL(/#\/food\/171688$/);
  await page.reload();
  await expect(page.locator("main h1")).toContainText("Apple");
  await expect(page.locator("dialog,[role=dialog]")).toHaveCount(0);
  await page.goBack();
  await expect(page.locator("main h1")).toHaveText("Vitamin C");
});
test("customise a batch, reload and add a dish to the week",async({page})=>{
  await page.goto("/");
  await page.getByRole("button",{name:/Dishes/}).click();
  await page.getByText("Chicken biryani",{exact:true}).click();
  await page.getByText("Make my own version").click();
  await page.getByLabel("Recipe name").fill("Family rice");
  await page.getByText("Double batch").click();
  await expect(page.getByLabel("Finished weight (g)")).toHaveValue("2360");
  await page.getByText("Save recipe").click();
  await expect(page.locator("main h1")).toHaveText("Family rice");
  await page.reload();
  await expect(page.locator(".batch")).toContainText("295 g");
  await page.getByText("Add to week").click();
  await expect(page.locator(".row").first()).toContainText("Family rice");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
