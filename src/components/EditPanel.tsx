import { useRef } from "react";
import svgDraw from "@stratakit/icons/draw.svg";
import svgLine from "@stratakit/icons/line.svg";
import svgArc from "@stratakit/icons/arc.svg";
import svgAutomagic from "@stratakit/icons/automagic.svg";
import svgMeasureRadius from "@stratakit/icons/measure-radius.svg";
import VerticalToolRail from "./VerticalToolRail.tsx";
import EditWorkspace from "./EditWorkspace.tsx";
import ToolbarMoreMenu from "./ToolbarMoreMenu.tsx";
import { useToolbarOverflow } from "../hooks/useToolbarOverflow.ts";

/**
 * The "Edit" panel: hosts the folded-paper SVG (built by the engine into
 * `hostRef`) plus the cut-history toolbar and zoom badge. While a
 * multi-segment straight cut is pending it also shows a "Cancel cut" button
 * over the canvas.
 */
export default function EditPanel({ hostRef, previewSvg, activeTool, circleResizeMode, straightCutPending, canUndo, canRedo, onSelectTool, onToggleCircleResize, onCancelStraightCut, onNew, onUndo, onRedo, onRandomCut }) {
  const tools = [
    {
      id: "freehand",
      label: "Freehand tool",
      icon: svgDraw,
      isActive: activeTool === "freehand",
      onClick: () => onSelectTool?.("freehand")
    },
    {
      id: "straight",
      label: "Straight tool",
      icon: svgLine,
      tooltip: "Straight tool",
      shortcutDesktop: "Shift while drawing",
      shortcutMobile: "Long-press to arm",
      isActive: activeTool === "straight",
      onClick: () => onSelectTool?.("straight")
    },
    {
      id: "circle",
      label: "Circle tool",
      icon: svgArc,
      tooltip: "Circle tool",
      shortcutDesktop: "Ctrl/Command + wheel to resize, click to cut",
      shortcutMobile: "Use Resize circle, pinch, then tap",
      isActive: activeTool === "circle",
      onClick: () => onSelectTool?.("circle")
    },
    ...(activeTool === "circle" ? [{
      id: "resize-circle",
      label: "Resize circle",
      icon: svgMeasureRadius,
      tooltip: "Resize circle",
      shortcutDesktop: "Ctrl/Command + wheel",
      shortcutMobile: "Tap to toggle pinch resizing",
      isActive: circleResizeMode,
      onClick: () => onToggleCircleResize?.()
    }] : []),
    {
      id: "random-cut",
      label: "Random cut",
      tooltip: "Random cut",
      icon: svgAutomagic,
      buttonId: "randomCutBtn",
      onClick: () => onRandomCut?.()
    }
  ];

  const actionsRef = useRef(null);
  const newBtnRef = useRef(null);
  const undoBtnRef = useRef(null);
  const redoBtnRef = useRef(null);
  const moreBtnRef = useRef(null);
  const compact = useToolbarOverflow(actionsRef, [newBtnRef, undoBtnRef, redoBtnRef]);

  return (
    <div className="panel">
      <h2 className="panelHeader"><span className="panelTitle">Edit</span></h2>
      <EditWorkspace previewSvg={previewSvg}>
        <VerticalToolRail tools={tools} className="editToolsRail" ariaLabel="Edit tools" />
        <div className="panelSvgHost" ref={hostRef} />
        {straightCutPending && (
          <button
            type="button"
            className="straightCutCancel"
            onClick={() => onCancelStraightCut?.()}
          >
            Cancel cut
          </button>
        )}
      </EditWorkspace>
      <div className="panelToolbar">
        <span className="panelActions" ref={actionsRef}>
          <button id="resetBtn" ref={newBtnRef} type="button" onClick={onNew}>New</button>
          <button id="undoBtn" ref={undoBtnRef} type="button" hidden={compact} onClick={onUndo} disabled={!canUndo}>Undo</button>
          <button id="redoBtn" ref={redoBtnRef} type="button" hidden={compact} onClick={onRedo} disabled={!canRedo}>Redo</button>
          {compact && (
            <ToolbarMoreMenu
              ref={moreBtnRef}
              items={[
                { key: "undo", label: "Undo", disabled: !canUndo, onClick: onUndo },
                { key: "redo", label: "Redo", disabled: !canRedo, onClick: onRedo }
              ]}
            />
          )}
        </span>
        <span className="panelZoomControls">
          <button type="button" data-zoom-reset-for="foldedCanvas" hidden>Reset</button>
          <span className="panelZoom" data-zoom-badge-for="foldedCanvas" />
        </span>
      </div>
    </div>
  );
}
