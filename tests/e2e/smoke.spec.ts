import { expect, test } from "@playwright/test";

test("demo runtime supports login, analyze, generate, and finalize", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByTestId("demo-login-button")).toBeVisible();
  await page.getByTestId("demo-login-button").click();

  await page.waitForURL("**/dashboard");
  await expect(page.getByText("New Analysis")).toBeVisible();

  await page.getByTestId("youtube-url-input").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.getByTestId("analyze-button").click();

  await expect(
    page.locator("h3").filter({ hasText: "How Top Creators Engineer Click-Worthy Thumbnails" }),
  ).toBeVisible();

  await page.getByTestId("generate-concepts-button").click();

  await expect(page.getByRole("heading", { name: "Generated Variants" })).toBeVisible();
  await expect(page.locator('img[alt="Variant"]').first()).toBeVisible();

  await page.getByTestId("finalize-button").click();

  const downloadLink = page.getByTestId("final-download-link");
  await expect(downloadLink).toBeVisible();
  await expect(downloadLink).toHaveAttribute("href", /data:image\/png;base64,/);
});
