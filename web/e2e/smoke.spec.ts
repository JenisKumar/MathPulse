import { expect, test } from "@playwright/test";

test("overview, R1, R2, R3 and hover bio work", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("credible voices");
  await page.getByRole("link", { name: "R1 Sentiment" }).click();
  await expect(page.getByText("R1 table")).toBeVisible();
  await page.getByRole("link", { name: "R2 Impact" }).click();
  await expect(page.getByText("Per activity")).toBeVisible();
  await page.getByRole("link", { name: "R3 Sources & People" }).click();
  const name = page.locator("[data-person]").first();
  await name.hover();
  await expect(page.getByTestId("bio")).toBeVisible();
});

test("hand-check page labels a voice and keeps it after reload", async ({ page }) => {
  await page.goto("/annotate/");
  await page.getByLabel("Your name").fill("Smoke Test");
  await page.getByRole("radio").first().click();
  await expect(page.getByText(/Sentiment 1\/25/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Sentiment 1\/25/)).toBeVisible();
});
