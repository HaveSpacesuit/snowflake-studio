import { expect, test } from "@playwright/test";

const COLLECTION_KEY = "snowflakeStudio.collection.v1";
const STARTER_COUNT = 10;

const readCollection = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), COLLECTION_KEY);

test("first Collection visit seeds the starter snowflakes once", async ({ page }) => {
  await page.goto("/collection.html");

  await expect(page.locator(".collectionTile")).toHaveCount(STARTER_COUNT);
  await expect(page.locator("#collectionEmpty")).toBeHidden();
  const seeded = await readCollection(page);
  expect(seeded).toHaveLength(STARTER_COUNT);
  expect(new Set(seeded.map((item) => item.id)).size).toBe(STARTER_COUNT);
  for (const item of seeded) {
    expect(item.id).toMatch(/^default-/);
    expect(item.previewSvg).toContain("<svg");
    expect(item.paperGeom.length).toBeGreaterThan(0);
    expect(
      item.paperGeom.flatMap((polygon) => polygon.slice(1)),
      `${item.id} has a hole that cannot be cut in from the folded paper's edges`
    ).toEqual([]);
  }

  await page.reload();
  await expect(page.locator(".collectionTile")).toHaveCount(STARTER_COUNT);
  expect(await readCollection(page)).toEqual(seeded);
});

test("every starter can print cutting instructions", async ({ page }) => {
  await page.goto("/collection.html");
  await page.evaluate(() => {
    window.__printedSheets = [];
    window.print = () => {
      window.__printedSheets.push({
        wedge: document.querySelectorAll(".printSheet .printWedgeCutLine").length,
        preview: Boolean(document.querySelector(".printSheet .printPreviewSvg svg")),
        footerTop: getComputedStyle(document.querySelector(".printSheet .printFooter")).top
      });
    };
  });

  const tiles = page.locator(".collectionTile");
  await expect(tiles).toHaveCount(STARTER_COUNT);
  for (let i = 0; i < STARTER_COUNT; i += 1) {
    await tiles.nth(i).getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("menuitem", { name: "Print instructions", exact: true }).click();
    await expect.poll(() => page.evaluate(() => window.__printedSheets.length)).toBe(i + 1);
  }
  for (const sheet of await page.evaluate(() => window.__printedSheets)) {
    expect(sheet.wedge).toBeGreaterThan(0);
    expect(sheet.preview).toBe(true);
    expect(Number.parseFloat(sheet.footerTop)).toBeCloseTo(-18.9, 0);
  }
});

test("deleted starters are not re-seeded", async ({ page }) => {
  // Narrow enough that each tile's Delete lives in its More menu (see collection-menu.spec.js).
  await page.setViewportSize({ width: 200, height: 568 });
  await page.goto("/collection.html");
  const tiles = page.locator(".collectionTile");
  await expect(tiles).toHaveCount(STARTER_COUNT);
  const [deleted] = await readCollection(page);

  await tiles.first().getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page.locator("#collectionConfirmOk").click();
  await expect(tiles).toHaveCount(STARTER_COUNT - 1);
  await page.reload();
  await expect(tiles).toHaveCount(STARTER_COUNT - 1);
  expect((await readCollection(page)).map((item) => item.id)).not.toContain(deleted.id);

  await page.locator("#clearCollectionBtn").click();
  await page.locator("#collectionConfirmOk").click();
  await expect(page.locator("#collectionEmpty")).toBeVisible();
  await page.reload();
  await expect(page.locator("#collectionEmpty")).toBeVisible();
  expect(await readCollection(page)).toEqual([]);
});

test("first Studio save is added ahead of the starters", async ({ page }) => {
  await page.goto("/index.html");
  await page.locator("#randomCutBtn").click();
  await page.locator("#saveToCollectionBtn").click();
  await expect(page.locator("#saveToCollectionBtn")).toBeDisabled();

  const collection = await readCollection(page);
  expect(collection).toHaveLength(STARTER_COUNT + 1);
  expect(collection[0].id).not.toMatch(/^default-/);
  expect(collection.slice(1).every((item) => item.id.startsWith("default-"))).toBe(true);
});

test("editing a starter loads it into Studio unchanged", async ({ page }) => {
  await page.goto("/collection.html");
  const [starter] = await readCollection(page);
  await page.locator(".collectionTile").first().locator(".collectionEditBtn").click();

  await expect(page).toHaveURL(/index\.html$/);
  await expect(page.locator("#saveToCollectionBtn")).toBeDisabled();
  const active = await page.evaluate(() => JSON.parse(localStorage.getItem("snowflakeStudio.active.v1")));
  expect(JSON.stringify({ paperGeom: active.paperGeom, options: active.options })).toBe(
    JSON.stringify({ paperGeom: starter.paperGeom, options: starter.options })
  );
});
