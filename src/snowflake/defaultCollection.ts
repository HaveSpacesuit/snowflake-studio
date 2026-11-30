// Starter snowflakes seeded into a visitor's collection the first time it is
// loaded, to offer some creative inspiration. Once seeded they are ordinary
// collection items: they can be edited, shared, or deleted, and are never
// re-added after the collection has been saved (even if it is later emptied).
//
// The starters are traced from real paper snowflakes. Each entry in
// defaultSnowflakes.json stores only an id and the folded `paperGeom` (the same
// field as in a `.snowflake.json` share file); every starter uses the default
// display options. Keep starters six-sided so their cutting instructions can
// be printed, and make every cut start from a fold or the outer edge (no holes
// in the folded `paperGeom`) so they are easy to cut from folded paper.
// Preview SVGs are generated at seed time rather than stored here to keep the
// bundle small.

import { STORAGE_SCHEMA_VERSION } from "../constants.ts";
import { normalizeGeom } from "../geometry/polygon.ts";
import { buildPreviewSvgFromPaperGeom } from "../print/previewSvg.ts";
import defaultSnowflakes from "./defaultSnowflakes.json";
import { normalizeSnowflakeOptions } from "./options.ts";

export function buildDefaultCollectionItems(now = Date.now()) {
  const items = [];
  for (const entry of defaultSnowflakes) {
    const paperGeom = normalizeGeom(entry.paperGeom);
    if (paperGeom.length === 0) continue;
    const options = normalizeSnowflakeOptions(null);
    const previewSvg = buildPreviewSvgFromPaperGeom(paperGeom, options);
    if (!previewSvg) continue;
    items.push({
      id: entry.id,
      schemaVersion: STORAGE_SCHEMA_VERSION,
      previewSvg,
      createdAt: now,
      paperGeom,
      options
    });
  }
  return items;
}
