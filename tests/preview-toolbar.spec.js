import { expect, test } from "@playwright/test";

test("Preview actions follow print, save, export, options order", async ({ page }) => {
  await page.goto("/index.html");
  const preview = page.locator(".panel").filter({ has: page.getByRole("heading", { name: "Preview", exact: true }) });
  await expect(preview.locator(".panelActions > button:visible")).toHaveText([
    "Print instructions", "Save to collection", "Export SVG", "Options"
  ]);
});
