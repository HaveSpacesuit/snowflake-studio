import { expect, test } from "@playwright/test";

test("Preview actions follow print, save, export, options order", async ({ page }) => {
  await page.goto("/index.html");
  const preview = page.locator(".panel").filter({ has: page.getByRole("heading", { name: "Preview", exact: true }) });
  await expect(preview.locator(".panelActions > button:visible")).toHaveText([
    "Print instructions", "Save to collection", "Export SVG", "Options"
  ]);
});

for (const width of [320, 390, 768, 950, 1200]) {
  test(`Preview toolbar fits one row at ${width}px and after resizing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/index.html");
    const preview = page.locator(".panel").filter({ has: page.getByRole("heading", { name: "Preview", exact: true }) });
    const toolbar = preview.locator(".panelToolbar");
    const expectSingleRow = async () => {
      await expect.poll(() => toolbar.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const controls = [...element.querySelectorAll("button, .panelZoom")].filter(control => control.getClientRects().length);
        return rect.right <= document.documentElement.clientWidth && controls.every((control, index) => {
          const bounds = control.getBoundingClientRect();
          const previous = controls[index - 1]?.getBoundingClientRect();
          return bounds.left >= rect.left - 1 && bounds.right <= rect.right + 1
            && (!previous || bounds.left >= previous.right - 1)
            && Math.abs(bounds.top + bounds.height / 2 - (rect.top + rect.height / 2)) < 1;
        });
      })).toBe(true);
    };
    await expectSingleRow();
    await page.setViewportSize({ width: 320, height: 844 });
    await expect(preview.locator(".panelActions > button:visible")).toHaveText(["Print instructions", "More"]);
    await expectSingleRow();

    await preview.getByRole("button", { name: "More", exact: true }).click();
    await expect(page.getByRole("menuitem")).toHaveText(["Save to collection", "Export SVG", "Options"]);
    await expect(page.getByRole("menuitem", { name: "Save to collection", exact: true })).toBeDisabled();
    await page.getByRole("menuitem", { name: "Options", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    const canvas = preview.locator("#unfoldedCanvas");
    await canvas.hover();
    await page.mouse.wheel(0, -500);
    const resetZoom = preview.locator('[data-zoom-reset-for="unfoldedCanvas"]');
    await expect(resetZoom).toBeVisible();
    await expectSingleRow();
    await preview.getByRole("button", { name: "More", exact: true }).click();
    await expect(page.getByRole("menuitem")).toHaveText([
      "Print instructions", "Save to collection", "Export SVG", "Options"
    ]);
    await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
    await page.getByRole("menuitem", { name: "Print instructions", exact: true }).click();
    expect(await page.evaluate(() => window.__printed)).toBe(true);
    await resetZoom.click();

    await page.setViewportSize({ width: 1200, height: 900 });
    await expect(preview.locator(".panelActions > button:visible")).toHaveText([
      "Print instructions", "Save to collection", "Export SVG", "Options"
    ]);
    await expectSingleRow();
    await page.locator("#randomCutBtn").click();
    await page.setViewportSize({ width: 390, height: 844 });
    await preview.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("menuitem", { name: "Save to collection", exact: true }).click();
    await expect(page.locator("#status")).toHaveText("Saved to collection.");
    await preview.getByRole("button", { name: "More", exact: true }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Export SVG", exact: true }).click();
    expect(await (await downloadPromise).failure()).toBeNull();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await preview.getByRole("button", { name: "More", exact: true }).click();
    await page.setViewportSize({ width: 1200, height: 900 });
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
}
