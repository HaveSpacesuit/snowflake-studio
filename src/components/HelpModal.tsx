import { useEffect } from "react";
import { useDialogFocus } from "../hooks/useDialogFocus.ts";

/** Static "How to use" dialog, shown from the Studio header. */
export default function HelpModal({ open, onClose }) {
  const ref = useDialogFocus(open);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleBackdropClick = (event) => {
    if (event.target === ref.current) ref.current.close();
  };

  return (
    <dialog
      ref={ref}
      className="helpModal"
      aria-labelledby="helpModalTitle"
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <form method="dialog" className="helpModalContent">
        <div className="helpModalHeader">
          <h2 id="helpModalTitle">How Snowflake Studio Works</h2>
          <button type="submit" className="helpCloseButton" aria-label="Close help dialog">Close</button>
        </div>

        <p className="helpLead">
          Draw cuts on the folded paper in <strong>Edit</strong> and watch the snowflake unfold in
          <strong> Preview</strong>. Choose <strong>Quick demo</strong> beside <strong>How to use</strong> to
          watch a cut, see the result, and preview the instruction sheet without changing your design.
        </p>

        <div className="helpGrid">
          <section className="helpDesktopOnly">
            <h3>Desktop controls</h3>
            <ul>
              <li><strong>Wheel</strong> over either panel zooms that panel. <strong>Middle-click and drag</strong> a zoomed panel to pan.</li>
              <li>Choose <strong>Freehand</strong>, <strong>Straight</strong>, or <strong>Circle</strong> from the Edit tool rail.</li>
              <li>Hold <strong>Shift</strong> while drawing to make the next freehand stroke straight.</li>
              <li>For a straight cut with corners, click or drag to add each segment. If you started with <strong>Shift</strong>, keep holding it until you finish; releasing it cancels the cut. In the regular editor, <strong>Esc</strong> also cancels a pending cut.</li>
              <li>In <strong>Circle</strong> mode, move the pointer to position the circle, use <strong>Ctrl + wheel</strong> (or <strong>Command + wheel</strong> on macOS) to resize it, then click to cut.</li>
              <li>Hold <strong>Ctrl</strong> or <strong>Command</strong> while drawing in Edit to temporarily use Circle mode without changing the selected tool.</li>
              <li>Keyboard shortcuts are <strong>Ctrl + Z</strong> / <strong>Ctrl + Y</strong> on Windows and Linux, and <strong>Command + Z</strong> / <strong>Command + Shift + Z</strong> on macOS.</li>
            </ul>
          </section>

          <section className="helpMobileOnly">
            <h3>Touch controls</h3>
            <ul>
              <li><strong>Pinch with two fingers</strong> on either panel to zoom.</li>
              <li>Choose <strong>Freehand</strong>, <strong>Straight</strong>, or <strong>Circle</strong> from the Edit tool rail.</li>
              <li><strong>Long-press</strong> on Edit to arm a one-time straight cut, then drag through the paper.</li>
              <li>For a straight cut with corners, tap or drag to add each segment.</li>
              <li>In <strong>Circle</strong> mode, tap <strong>Resize circle</strong>, pinch to change the radius, then turn off <strong>Resize circle</strong> and tap the paper where you want to cut.</li>
            </ul>
          </section>

          <section>
            <h3>Making valid cuts</h3>
            <ul>
              <li>Start and finish freehand and straight cuts just <strong>outside</strong> the paper. You can cross the same edge twice, but a stroke entirely inside the paper won't cut. Starting close to an edge snaps the stroke to it.</li>
              <li>To turn a corner, start a straight cut outside the paper and release inside it. Keep adding segments until one leaves the paper. The whole path counts as one cut. While the cut is pending, <strong>Cancel cut</strong> abandons it and <strong>Undo</strong> removes the last corner in the regular editor.</li>
              <li>A circle must overlap the paper. It removes whichever side contains less paper: the inside for a small hole, or the outside if the circle contains most of the paper.</li>
              <li><strong>Random cut</strong> tries a cut with the selected tool. If it can't find one, try again or switch tools.</li>
            </ul>
          </section>

          <section>
            <h3>Workspace and appearance</h3>
            <ul>
              <li>Click or tap <strong>Preview</strong> to pause or resume the spin. Use <strong>Reset</strong> beside a panel's zoom badge to reset that view.</li>
              <li>Choose <strong>Enter full screen</strong> in the bottom-right corner of Edit for more room. Drag the small preview, move it with the arrow keys when focused, or click or tap it to switch sides. Choose <strong>Exit full screen</strong> or press <strong>Esc</strong> to return with edits and zoom intact.</li>
              <li><strong>Undo</strong> and <strong>Redo</strong> step through cuts in the regular editor. On narrow screens they may be under <strong>More</strong>. <strong>New</strong> clears cuts and history but keeps your snowflake options. It asks before clearing changed work.</li>
              <li><strong>Options</strong> lets you choose outline, body, or both, and adjust colors and outline thickness. Appearance changes show live. Choose <strong>Save</strong> to keep them, <strong>Cancel</strong> to discard them, or <strong>Restore defaults</strong> to reset the snowflake settings before saving.</li>
              <li>Side count can be set from <strong>4 through 10</strong>. Saving a different side count starts a new snowflake and discards your cuts.</li>
              <li>By default, trimming away the entire outer edge makes the remaining design grow back to that edge without changing its proportions. <strong>Undo</strong> reverts the cut and the growth together.</li>
            </ul>
          </section>

          <section>
            <h3>Save, share, and print</h3>
            <ul>
              <li>Studio remembers your work in progress in this browser. <strong>Save to collection</strong> keeps a separate copy. There's no account or sync, and clearing site data removes local designs.</li>
              <li><strong>Collection</strong> starts with example snowflakes. Choose <strong>Edit</strong> to open a saved design in Studio; you'll be asked before replacing work in progress. Use <strong>Delete</strong> on a tile or <strong>Clear all</strong> to remove saved designs.</li>
              <li><strong>Share</strong> downloads a <code>.snowflake.json</code> file you can bring into another browser or device using <strong>Import</strong> in Collection. Saves and imports go to the front; the collection keeps the newest <strong>120 designs</strong>.</li>
              <li>For a <strong>six-sided</strong> design, choose <strong>Print instructions</strong> in Studio to print the sheet of fold lines, cut lines, and directions. Set Letter or A4 under <strong>Options</strong> and match it in the browser's print dialog.</li>
              <li>For a saved six-sided design, choose <strong>Print instructions</strong> in its <strong>More</strong> menu in Collection. Collection uses a Letter-size sheet. Choose <strong>Save instructions</strong> in the same menu to download a PDF directly, or <strong>Save as PDF</strong> in the print dialog if available.</li>
            </ul>
          </section>
        </div>

        <p className="helpFooter">
          <a
            href="https://github.com/HaveSpacesuit/snowflake-studio/issues/new"
            target="_blank"
            rel="noreferrer"
          >
            Submit bug report
          </a>
        </p>
      </form>
    </dialog>
  );
}
