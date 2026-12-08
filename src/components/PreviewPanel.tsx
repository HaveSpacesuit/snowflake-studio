import { useRef } from "react";
import ToolbarMoreMenu from "./ToolbarMoreMenu.tsx";
import { useToolbarOverflow } from "../hooks/useToolbarOverflow.ts";

/**
 * The "Preview" panel: hosts the unfolded snowflake SVG (built by the engine
 * into `hostRef`) plus the save/export/options toolbar and zoom badge.
 */
export default function PreviewPanel({ hostRef, canSave, canPrint, onSave, onExport, onOptions, onPrint }) {
  const actionsRef = useRef<HTMLSpanElement>(null);
  const printBtnRef = useRef<HTMLButtonElement>(null);
  const saveBtnRef = useRef<HTMLButtonElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const optionsBtnRef = useRef<HTMLButtonElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const compact = useToolbarOverflow(actionsRef, [printBtnRef, saveBtnRef, exportBtnRef, optionsBtnRef]);
  const hidePrint = useToolbarOverflow(actionsRef, [printBtnRef, moreBtnRef]);
  const printTitle = canPrint ? "Print snowflake instructions" : "Printing instructions is available for six-sided snowflakes only.";

  return (
    <div className="panel">
      <h2 className="panelHeader"><span className="panelTitle">Preview</span></h2>
      <div className="panelSvgHost" ref={hostRef} />
      <div className="panelToolbar">
        <span className="panelActions" ref={actionsRef}>
          <button
            id="printBtn"
            ref={printBtnRef}
            type="button"
            hidden={compact && hidePrint}
            onClick={onPrint}
            disabled={!canPrint}
            title={printTitle}
          >
            Print instructions
          </button>
          <button id="saveToCollectionBtn" ref={saveBtnRef} type="button" hidden={compact} onClick={onSave} disabled={!canSave}>
            Save to collection
          </button>
          <button id="exportSvgBtn" ref={exportBtnRef} type="button" hidden={compact} onClick={onExport}>Export SVG</button>
          <button id="optionsBtn" ref={optionsBtnRef} type="button" hidden={compact} aria-haspopup="dialog" onClick={onOptions}>Options</button>
          <ToolbarMoreMenu ref={moreBtnRef} hidden={!compact} items={[
            ...(hidePrint ? [{ key: "print", label: "Print instructions", disabled: !canPrint, title: printTitle, onClick: onPrint }] : []),
            { key: "save", label: "Save to collection", disabled: !canSave, onClick: onSave },
            { key: "export", label: "Export SVG", onClick: onExport },
            { key: "options", label: "Options", onClick: onOptions }
          ]} />
        </span>
        <span className="panelZoomControls">
          <button type="button" data-zoom-reset-for="unfoldedCanvas" hidden>Reset</button>
          <span className="panelZoom" data-zoom-badge-for="unfoldedCanvas" />
        </span>
      </div>
    </div>
  );
}
