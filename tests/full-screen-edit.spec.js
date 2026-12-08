import { expect, test } from "@playwright/test";

function paperPoint(page, x, y) {
  return page.locator('#foldedCanvas [data-role="paper-shape"]').evaluate((path, [x, y]) =>
    new DOMPoint(x, y).matrixTransform(path.getScreenCTM()).toJSON(), [x, y]);
}

test("full screen isolates the editor and returns the same zoomed, undoable design", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto("/index.html");
  const enter = page.getByRole("button", { name: "Enter full screen" });
  const editor = page.getByRole("dialog", { name: "Full screen editor" });
  const canvas = page.locator("#foldedCanvas");
  const paper = canvas.locator('[data-role="paper-shape"]');
  const initialPaper = await paper.getAttribute("d");
  await enter.click();
  const box = await editor.boundingBox();
  expect(box.width).toBeLessThan(1600);
  expect(box.height).toBeLessThan(1200);
  expect(box.x).toBe((1600 - box.width) / 2);
  expect(box.y).toBe((1200 - box.height) / 2);
  expect(await canvas.boundingBox()).toEqual(box);
  await expect(page.getByRole("toolbar", { name: "Edit tools" })).toBeVisible();
  await expect(editor.getByRole("heading", { name: "Preview" })).toHaveCount(0);
  await expect(editor.getByRole("button", { name: /^(New|Undo|Reset|How to use)$/ })).toHaveCount(0);
  await expect(editor.getByRole("link", { name: "Collection" })).toHaveCount(0);
  await page.locator("#resetBtn").evaluate(button => button.focus());
  await expect(editor.getByRole("button", { name: "Exit full screen" })).toBeFocused();
  expect(await editor.evaluate(dialog => document.elementFromPoint(10, 10) === dialog)).toBe(true);

  const thumbnail = editor.getByRole("button", { name: /^Snowflake preview/ });
  const previewBody = thumbnail.locator(".printPreviewBody");
  const initialPreview = await previewBody.getAttribute("d");
  const start = await thumbnail.boundingBox();
  expect(start.x + start.width).toBeCloseTo(box.x + box.width - 10);
  expect(start.y).toBeCloseTo(box.y + 10);
  await page.mouse.move(start.x + 12, start.y + 12);
  await page.mouse.down();
  await page.mouse.move(start.x - 100, start.y + 160, { steps: 4 });
  await page.mouse.up();
  const moved = await thumbnail.boundingBox();
  expect(moved.x).toBeCloseTo(start.x - 112);
  expect(moved.y).toBeCloseTo(start.y + 148);
  await thumbnail.press("ArrowDown");
  expect((await thumbnail.boundingBox()).y).toBeGreaterThan(moved.y);
  await expect(paper).toHaveAttribute("d", initialPaper);

  await editor.getByRole("button", { name: "Random cut" }).click();
  await expect(previewBody).not.toHaveAttribute("d", initialPreview);
  const cut = await paper.getAttribute("d");
  await page.keyboard.press("Control+z");
  await expect(paper).toHaveAttribute("d", cut);
  await canvas.hover();
  await page.mouse.wheel(0, -240);
  await expect.poll(async () => Number(await canvas.getAttribute("data-zoom-scale"))).toBeGreaterThan(1);
  const zoom = await canvas.getAttribute("data-zoom-scale");
  await editor.getByRole("button", { name: "Exit full screen" }).click();
  await expect(enter).toBeFocused();
  await expect(canvas).toHaveAttribute("data-zoom-scale", zoom);
  await expect(paper).toHaveAttribute("d", cut);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(paper).toHaveAttribute("d", initialPaper);
});

test("a pending straight cut can be continued after entering and leaving full screen", async ({ page }) => {
  await page.goto("/index.html");
  await page.getByRole("button", { name: "Straight tool" }).click();
  const start = await paperPoint(page, 235, 90);
  const corner = await paperPoint(page, 235, 220);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.up();
  const cancel = page.getByRole("button", { name: "Cancel cut" });
  await expect(cancel).toBeVisible();
  await page.getByRole("button", { name: "Enter full screen" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Cancel cut" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(cancel).toBeVisible();
  const end = await paperPoint(page, 140, 230);
  await page.mouse.click(end.x, end.y);
  await expect(cancel).toHaveCount(0);
  await expect(page.locator("#status")).toContainText("Accepted (edge-to-edge, 2 segments)");
});

test.describe("touch editor", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("fills the phone, maps taps onto the paper, and keeps pinch separate from cuts", async ({ page }) => {
    await page.goto("/index.html");
    const enter = page.getByRole("button", { name: "Enter full screen" });
    await enter.tap();
    const editor = page.getByRole("dialog", { name: "Full screen editor" });
    const canvas = editor.locator("#foldedCanvas");
    expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });
    const paper = canvas.locator('[data-role="paper-shape"]');
    await editor.getByRole("button", { name: "Circle tool" }).tap();
    const tap = await paperPoint(page, 235, 167);
    await page.touchscreen.tap(tap.x, tap.y);
    // Both sides of the intended circular hole should be empty, even in a tall viewport.
    expect(await paper.evaluate(path => [139, 195].map(y => path.isPointInFill(new DOMPoint(235, y))))).toEqual([false, false]);
    const cut = await paper.getAttribute("d");

    const cdp = await page.context().newCDPSession(page);
    const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await touch("touchStart", [{ x: 150, y: 400 }, { x: 230, y: 400 }]);
    await touch("touchMove", [{ x: 110, y: 400 }, { x: 270, y: 400 }]);
    await touch("touchEnd", []);
    await expect(canvas).toHaveAttribute("data-zoom-scale", "2.0000");
    await expect(paper).toHaveAttribute("d", cut);

    const thumb = editor.getByRole("button", { name: /^Snowflake preview/ });
    const start = await thumb.boundingBox();
    await touch("touchStart", [{ x: start.x + 20, y: start.y + 20 }]);
    await touch("touchMove", [{ x: 215, y: 685 }]);
    await touch("touchEnd", []);
    expect((await thumb.boundingBox()).y).toBeCloseTo(665);
    await page.setViewportSize({ width: 844, height: 390 });
    const rotated = await thumb.boundingBox();
    expect(rotated.y + rotated.height).toBeLessThan(390);
    await thumb.tap();
    expect((await thumb.boundingBox()).x).not.toBe(rotated.x);
    await expect(paper).toHaveAttribute("d", cut);
    await page.keyboard.press("Escape");
    await expect(editor).toHaveCount(0);
    await expect(enter).toBeFocused();
    await expect(page.getByRole("button", { name: "Circle tool" })).toHaveAttribute("aria-pressed", "true");
  });
});
