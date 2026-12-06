import { createBasePaperGeomForSideCount, getOuterBaseForSideCount } from "../geometry/paper.ts";
import { computeCutOutcome, prettifyCutPath } from "../geometry/cuts.ts";
import { multiPolygonToPath } from "../geometry/polygon.ts";
import { PRINT_CONFIG } from "../print/config.ts";
import { buildPreviewSvgFromPaperGeom } from "../print/previewSvg.ts";

/** One freehand stroke, in the same folded-paper coordinates as the editor. */
export function createQuickDemo() {
  const sideCount = PRINT_CONFIG.supportedSideCount;
  const base = createBasePaperGeomForSideCount(sideCount);
  const stroke = prettifyCutPath([
    { x: 145, y: 253 }, { x: 178, y: 240 }, { x: 202, y: 224 }, { x: 214, y: 204 },
    { x: 215, y: 179 }, { x: 222, y: 154 }, { x: 237, y: 136 }, { x: 266, y: 108 }
  ]);
  const result = computeCutOutcome(base, stroke, "edge", getOuterBaseForSideCount(sideCount));
  if (!result?.finalGeom.length) throw new Error("The quick demo cut did not produce a snowflake.");
  return {
    basePath: multiPolygonToPath(base),
    strokePoints: stroke.map(({ x, y }) => `${x},${y}`).join(" "),
    cutPath: multiPolygonToPath(result.finalGeom),
    paperGeom: result.finalGeom,
    previewSvg: buildPreviewSvgFromPaperGeom(result.finalGeom, { sideCount }),
    sideCount
  };
}
