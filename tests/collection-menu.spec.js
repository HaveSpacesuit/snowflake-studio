import { expect, test } from "@playwright/test";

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
  await page.getByRole("button", { name: "More", exact: true }).click();
  const menu = page.getByRole("menu");
  await expect(menu.locator('[role="menuitem"], [role="separator"]')).toHaveText([
    "Print instructions", "Save instructions", "", "Share", "Delete"
  ]);
  await expect(menu.getByRole("separator")).toHaveCount(1);

  await page.setViewportSize({ width: 390, height: 568 });
  await expect(page.locator(".collectionShareBtn")).toBeVisible();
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
