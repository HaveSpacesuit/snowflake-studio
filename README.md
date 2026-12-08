# Snowflake Studio

Snowflake Studio is a client-side React 19 and Vite application for designing
paper snowflakes. Draw cuts on a folded triangular wedge and see the fully
unfolded result immediately. The app has no server or account system: designs
and the in-progress editor are stored in the browser's local storage.

## What the app provides

- Freehand, straight, circle, and generated random cuts.
- Live folded-paper editing and an animated unfolded Preview.
- Independent zoom for Edit and Preview; desktop middle-click dragging pans a
  zoomed panel.
- Undo/redo controls and keyboard shortcuts:
  `Ctrl+Z`/`Ctrl+Y` on Windows and Linux, or
  `Command+Z`/`Command+Shift+Z` on macOS.
- Preview representation options (outline, body, or both), body/outline
  colors, outline thickness, and four- through ten-sided snowflakes.
- Automatic expansion back to the paper's outer edge by default after cuts
  trim it away, so a printed and unfolded snowflake uses as much of the
  paper as possible.
- A local Collection page for reopening, deleting, sharing, importing, and
  printing saved designs, pre-filled with a few starter snowflakes on a first
  visit for inspiration.
- Printable cutting instructions for six-sided snowflakes through the browser
  print dialog, with the option to save as PDF if the print dialog supports it.

## User workflow

### First visit

The quick demo opens by itself the first time you visit Studio in a browser.
Step through it with **Next** to see a freehand stroke cross the folded paper,
unfold the result, and see the full printable sheet. The three steps use a
separate six-sided example and leave your design, undo history, and collection
untouched. Close it with **Get started**, the x button, or Escape. To print your
own six-sided design, choose **Print instructions** in Studio.
It will not reopen on later visits, but **Quick demo** beside **How to use**
replays it at any time.

### Draw and preview

The **Edit** panel shows the folded paper. The **Preview** panel shows the
unfolded snowflake and spins until it is clicked or tapped.

**Export SVG** downloads the current unfolded design as `snowflake.svg`, with
its body and outline settings and a transparent background, independent of
Preview zoom and animation.

The Preview toolbar lists **Print instructions**, **Save to collection**,
**Export SVG**, and **Options**, in that order. When the row cannot fit, secondary
actions move into **More** instead of wrapping; they return when space allows.
At very narrow widths, **Print instructions** also moves into **More** to
leave room for the zoom controls.

Freehand and straight cuts must cross the folded paper from an edge to an
edge. Start and finish just outside the paper; a start point close to an edge
is snapped to it. Returning through the same edge is allowed, but an
interior-only stroke is rejected. Circle cuts must be inside the paper or
overlap it to remove material. Circle cuts remove whichever side contains less
paper: the interior for small holes, or the exterior when a large circle
contains most of the snowflake.

Straight cuts can turn corners. A straight cut that starts outside the paper
and is released inside it waits at that corner; each click, tap, or drag adds
another straight segment from the last corner until one leaves the paper. The
whole path is then applied as one cut and one Undo step. While a cut is
waiting, Undo removes the last corner and `Esc` or **Cancel cut** abandons it.
When drawing with `Shift`, keep it held until the cut is done; releasing it
cancels the waiting cut.

On desktop, `Shift` while drawing makes a straight stroke. In Circle mode,
`Ctrl+wheel` (or `Command+wheel` on macOS) changes the radius and clicking
applies the cut. Holding `Ctrl`/`Command` temporarily uses Circle mode.
On touch devices, long-press Edit to arm a one-time straight cut. Select
**Resize circle** to use pinch for circle radius; turn it off to use pinch
for zoom.

Wheel or pinch zooms each panel. Desktop middle-click drag pans a zoomed
panel. Use **Reset** next to the zoom badge to reset that view. On narrow
screens, **Undo** and **Redo** may be under **More**. **New** clears changed
work after confirmation while keeping the current snowflake options, and
**Random cut** tries to generate a cut with the selected tool.

Choose **Enter full screen** in the bottom-right corner of Edit for a larger
drawing surface with just the cutting tools and a live unfolded thumbnail.
Drag the thumbnail out of the way, tap it to switch sides, or focus it and use
the arrow keys. Wheel and pinch still zoom the paper. Choose **Exit full screen**
in the same corner or press `Esc` to return with your edits and zoom intact.
Undo and redo are available back in the regular editor.

### Options and printing

**Options** applies appearance changes live while the dialog is open. Cancel
restores the values captured when the dialog opened. Changing side count from
4 through 10 changes the folded base geometry; saving that change starts a
new snowflake and discards the current cuts. Options carry over to new
snowflakes; use **Restore defaults** to reset them explicitly. Print paper size
can be Letter or A4.

By default, when cuts trim away the entire outer (top) edge of the folded
wedge, the remaining design is scaled up about the apex (the center of the
snowflake) until it touches the outer edge again. The design keeps its
proportions. If any part of the design still touches the edge, it does not
expand. Undo reverts both the cut and the expansion together.

Print actions are enabled only for six-sided snowflakes. In Studio,
**Print instructions** opens the browser's print dialog. Match the paper size
to the Letter or A4 setting in **Options**. For a saved design, choose
**Print instructions** in its **More** menu in Collection, which uses a
Letter-size sheet. **Save instructions** in that same menu downloads a
Letter-size PDF directly, without opening the print dialog or changing the
active Studio design. Alternatively, choose **Save as PDF** in the print dialog
if available. The sheet uses only pure black, with thin lines rather than gray
ones, and **Save instructions** snaps its PDF to pure black and white. Color
printers then use black ink, which prints sharper than color-ink gray.

### Collection and sharing

**Save to collection** stores a design locally. Collection stores up to 120
designs, newest first, including imports. Each saved design can be loaded
into Studio, deleted, or exported with **Share**. Share exports a portable
`.snowflake.json` file; use **Import** on the Collection page to add that file
to another browser.
If work is already in progress, loading a collection item asks before
replacing it. **Clear all** removes every saved collection item after
confirmation.

A browser's first visit starts the collection with a set of six-sided starter
snowflakes (defined in `src/snowflake/defaultSnowflakes.json`) for creative
inspiration. They are traced from real paper snowflakes and use the default
display options. They behave like any other saved design and can be edited,
shared, printed, or deleted. Starters are added only while the collection has
never been stored in that browser, so deleting them or using **Clear all**
removes them permanently. To add a starter, share a six-sided design (so its
instructions stay printable) and copy its `paperGeom` into that file with a
unique `default-*` id; starter `options` are not stored. Every starter cut must
start from a fold or the outer edge of the folded paper, so it can be cut with
scissors without piercing the paper; the folded `paperGeom` must therefore
contain no holes.

The active Studio design is persisted separately so a browser refresh or
return to Studio can restore work in progress. Starting a new snowflake clears
the cuts and history but keeps non-default snowflake options in the active
state so they survive a refresh. Clearing site data, using a different
browser/profile, or private browsing can remove or limit these locally stored
designs.

## Project layout

- `index.html` and `src/main.tsx` — Studio entry point.
- `collection.html` and `src/collection-main.tsx` — Collection entry point.
- `src/components/` — React UI, dialogs, navigation, collection tiles, and
  print layout.
- `src/studio/` — imperative SVG editor engine and input/rendering lifecycle.
- `src/geometry/` — polygon normalization, cut validation, unfolding, expanding
  a trimmed design to fill the paper, view transforms, and random-cut
  generation.
- `src/snowflake/` — option normalization, local persistence, starter
  collection designs, signatures, and portable share-file parsing.
- `src/print/` — print preview generation and PDF export.
- `tests/` — Playwright end-to-end tests.

The editor deliberately keeps geometry and pointer/touch handling outside
React. React owns page-level state such as dialogs, status messages, and
collection items; `useStudioEngine` bridges those values to the imperative
engine.

## Development

Prerequisites are Node.js 22 (the CI version; a current Node.js LTS release
should also work) and pnpm 11. The repository declares pnpm in
`package.json` and includes a lockfile, so use pnpm for reproducible installs.

```text
pnpm install
pnpm run dev
pnpm run typecheck
pnpm run build
pnpm run preview
pnpm test
```

`pnpm run dev` starts Vite with hot reload. The default development URLs are
`/index.html` for Studio and `/collection.html` for Collection. `typecheck`
runs TypeScript without emitting files, `build` writes both pages to `dist/`,
and `test` runs the Playwright suite with its configured Vite web server.
`preview` serves the production build locally.

## Deployment

`.github/workflows/deploy.yml` deploys to GitHub Pages on pushes to `main` and
on manual workflow dispatch. The workflow:

1. Installs Node 22 and pnpm.
2. Runs `pnpm install --frozen-lockfile`.
3. Runs `pnpm run typecheck` and `pnpm run build`, which emits both
   `dist/collection.html` and the `/collection/` friendly route.
4. Publishes `dist/` with the GitHub Pages deployment action.

In repository settings, select **Pages > Build and deployment > Source >
GitHub Actions**. A manual deployment can then be started from the
**Deploy to GitHub Pages** workflow.

## Reporting issues

Use the **Submit bug report** link in the Studio help dialog to open a GitHub
issue. Include the browser/OS, page (Studio or Collection), reproduction
steps, and whether the problem affects drawing, persistence, sharing, or
printing.
