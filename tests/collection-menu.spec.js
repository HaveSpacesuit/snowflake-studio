import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.beforeEach(async ({ page }) => {
  await page.goto("/index.html");
  // Skip the starter snowflakes so the Collection holds exactly one tile.
  await page.evaluate(() => localStorage.setItem("snowflakeStudio.collection.v1", "[]"));
  await page.locator("#randomCutBtn").click();
  await page.locator("#saveToCollectionBtn").click();
  await expect(page.locator("#saveToCollectionBtn")).toBeDisabled();
});

async function expectMenuWithinViewport(page) {
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect.poll(() => menu.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.left >= 8 && rect.right <= document.documentElement.clientWidth - 8
      && rect.top >= 8 && rect.bottom <= document.documentElement.clientHeight - 8;
  })).toBe(true);

  for (const name of ["Print instructions", "Save instructions"]) {
    const item = menu.getByRole("menuitem", { name, exact: true });
    await expect(item).toBeInViewport({ ratio: 1 });
    await item.click({ trial: true });
  }
}

for (const width of [320, 390, 768, 1200]) {
  test(`Collection More menu stays on screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 568 });
    await page.goto("/collection.html");
    const moreButton = page.getByRole("button", { name: "More", exact: true });

    await moreButton.click();
    await expectMenuWithinViewport(page);
    const trigger = await moreButton.boundingBox();
    const menu = await page.getByRole("menu").boundingBox();
    expect(Math.min(
      Math.abs(menu.y - (trigger.y + trigger.height)),
      Math.abs(trigger.y - (menu.y + menu.height))
    )).toBeLessThanOrEqual(5);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(moreButton).toHaveAttribute("aria-expanded", "false");
    await expect(moreButton).toBeFocused();

    await moreButton.click();
    await expectMenuWithinViewport(page);
    await page.getByRole("menuitem", { name: "Print instructions", exact: true }).focus();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(moreButton).toBeFocused();
  });

}

test("Collection More buttons stay in their tile toolbar in a full grid", async ({ page }) => {
  await page.evaluate(() => {
    const key = "snowflakeStudio.collection.v1";
    const [item] = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(Array.from({ length: 10 }, (_, index) => ({
      ...item, id: `tile-${index}`
    }))));
  });
  await page.goto("/collection.html");
  for (const width of [1200, 768, 390, 320, 1200]) {
    await page.setViewportSize({ width, height: 844 });
    const tile = page.locator(".collectionTile").first();
    const more = tile.getByRole("button", { name: "More", exact: true });
    await expect.poll(() => tile.evaluate((element) => {
      const actions = element.querySelector(".collectionTileActions").getBoundingClientRect();
      const edit = element.querySelector(".collectionEditBtn").getBoundingClientRect();
      const more = element.querySelector(".toolbarMoreBtn").getBoundingClientRect();
      return edit.top === more.top && more.right <= actions.right - 8;
    })).toBe(true);
    await more.click();
    await expectMenuWithinViewport(page);
    await page.keyboard.press("Escape");
  }
});

test("Collection More menu prioritizes instructions before compact actions", async ({ page }) => {
  await page.setViewportSize({ width: 200, height: 568 });
  await page.goto("/collection.html");
  const more = page.getByRole("button", { name: "More", exact: true });
  await expect(more).toHaveCSS("border-top-left-radius", "0px");
  await expect(more).not.toHaveCSS("border-top-right-radius", "0px");
  await more.click();
  const menu = page.getByRole("menu");
  await expect(menu.locator('[role="menuitem"], [role="separator"]')).toHaveText([
    "Print instructions", "Save instructions", "", "Share", "Delete"
  ]);
  await expect(menu.getByRole("separator")).toHaveCount(1);

  await page.setViewportSize({ width: 390, height: 568 });
  await expect(page.locator(".collectionShareBtn")).toBeVisible();
  const deleteButton = page.getByRole("button", { name: "Delete", exact: true });
  await expect(deleteButton).toHaveCSS("border-top-right-radius", "0px");
  await expect(deleteButton).toHaveCSS("border-bottom-right-radius", "0px");
  await expect(more).toHaveCSS("border-bottom-left-radius", "0px");
  await expect(more).not.toHaveCSS("border-bottom-right-radius", "0px");
  await expect(menu.locator('[role="menuitem"], [role="separator"]')).toHaveText([
    "Print instructions", "Save instructions"
  ]);
});

test("Escape cancels a compact tile's Delete confirmation and restores More focus", async ({ page }) => {
  await page.setViewportSize({ width: 200, height: 568 });
  await page.goto("/collection.html");
  const moreButton = page.getByRole("button", { name: "More", exact: true });
  await moreButton.click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(page.locator(".collectionTile")).toHaveCount(1);
  await expect(moreButton).toBeFocused();
});

test("open Collection More menu stays on screen after resizing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto("/collection.html");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await expectMenuWithinViewport(page);

  for (const width of [320, 768, 1200, 320]) {
    await page.setViewportSize({ width, height: 568 });
    await expectMenuWithinViewport(page);
  }
});

for (const width of [390, 1200]) {
  test(`Collection Save instructions downloads a populated PDF at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/collection.html");
    const activeState = await page.evaluate(() => localStorage.getItem("snowflakeStudio.active.v1"));
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function (type, ...args) {
        if (type === "image/png" && this.width > 1500 && this.height > 2000) {
          const pixels = this.getContext("2d").getImageData(0, 0, this.width, this.height).data;
          const ink = { foldsAndCuts: 0, instructions: 0, preview: 0 };
          let notBlackOrWhite = 0;
          for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
              const offset = (y * this.width + x) * 4;
              const [red, green, blue] = pixels.subarray(offset, offset + 3);
              if (red !== green || red !== blue || (red !== 0 && red !== 255)) notBlackOrWhite++;
              if (pixels[offset + 3] > 0 && pixels[offset] < 240) {
                const region = y < this.width ? "foldsAndCuts" : x < this.width * 0.7 ? "instructions" : "preview";
                ink[region]++;
              }
            }
          }
          window.__pdfCapture = { width: this.width, height: this.height, ink, notBlackOrWhite };
        }
        return original.call(this, type, ...args);
      };
    });

    await page.getByRole("button", { name: "More", exact: true }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Save instructions", exact: true }).click();
    await expect(page.locator("#collectionStatus")).toHaveText(/^Saved snowflake-instructions-.*\.pdf\.$/);
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^snowflake-instructions-\d{8}-\d{6}\.pdf$/);
    expect(await download.failure()).toBeNull();
    const pdf = await readFile(await download.path(), "latin1");
    expect(pdf.slice(0, 5)).toBe("%PDF-");
    expect(pdf.match(/\/Count (\d+)/)?.[1]).toBe("1");
    const pageSize = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    expect(Number(pageSize?.[1])).toBeCloseTo(612, 5);
    expect(Number(pageSize?.[2])).toBeCloseTo(792, 5);
    const capture = await page.evaluate(() => window.__pdfCapture);
    expect(capture.width).toBe(2448);
    expect(capture.height).toBe(3168);
    // Grays from anti-aliasing would print faintly in color ink.
    expect(capture.notBlackOrWhite).toBe(0);
    expect(capture.ink.foldsAndCuts).toBeGreaterThan(1000);
    expect(capture.ink.instructions).toBeGreaterThan(1000);
    expect(capture.ink.preview).toBeGreaterThan(300);
    await expect(page.locator("[data-print-sheet]")).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem("snowflakeStudio.active.v1"))).toBe(activeState);
    await page.getByRole("button", { name: "More", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "Save instructions", exact: true })).toBeEnabled();
  });
}
