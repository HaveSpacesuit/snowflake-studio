import { CSS_PIXELS_PER_MM, PRINT_CONFIG, type PrintPaperSize } from "./config.ts";

// 288 dpi keeps 0.1 mm fold lines unbroken after snapping to black and white.
const CAPTURE_SCALE = 3;

function makeInstructionsFilename() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `snowflake-instructions-${stamp}.pdf`;
}

/**
 * The sheet is drawn in black on white, but rasterizing anti-aliases thin
 * lines into grays that color printers lay down faintly in color ink.
 * Snapping every pixel to pure black or white keeps the PDF on black ink.
 */
function snapToBlackAndWhite(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Instructions capture canvas has no 2D context.");
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const value = pixels[offset] + pixels[offset + 1] + pixels[offset + 2] < 384 ? 0 : 255;
    pixels[offset] = value;
    pixels[offset + 1] = value;
    pixels[offset + 2] = value;
    pixels[offset + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}

export async function saveInstructionsPdf(printSheet: HTMLElement, paperSize: PrintPaperSize) {
  const paper = PRINT_CONFIG.paperSizes[paperSize];
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf")
  ]);
  await document.fonts?.ready;

  const canvas = await html2canvas(printSheet, {
    backgroundColor: "#ffffff",
    logging: false,
    scale: CAPTURE_SCALE,
    useCORS: true,
    windowWidth: Math.ceil(paper.widthMm * CSS_PIXELS_PER_MM),
    windowHeight: Math.ceil(paper.heightMm * CSS_PIXELS_PER_MM),
    onclone: (clonedDocument) => {
      const clonedSheet = clonedDocument.querySelector<HTMLElement>("[data-print-sheet]");
      if (!clonedSheet) throw new Error("Print sheet was not found in the cloned document.");
      clonedSheet.classList.add("printSheet--capture");
      // Computed transforms copied from the hidden sheet can override SVG rotation attributes.
      clonedSheet.querySelectorAll<SVGElement>(".printPreviewSvg svg [transform]").forEach((element) => {
        element.style.removeProperty("transform");
      });
    }
  });
  snapToBlackAndWhite(canvas);

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [paper.widthMm, paper.heightMm],
    compress: true
  });
  pdf.addImage(canvas, "PNG", 0, 0, paper.widthMm, paper.heightMm, undefined, "FAST");

  const filename = makeInstructionsFilename();
  pdf.save(filename);
  return filename;
}
