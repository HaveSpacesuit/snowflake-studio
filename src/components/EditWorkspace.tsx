import { useCallback, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import svgExpand from "@stratakit/icons/window-expand.svg";
import svgCollapse from "@stratakit/icons/window-collapse.svg";

function PreviewThumbnail({ previewSvg }: { previewSvg: string }) {
  const grab = useRef({ x: 0, y: 0, startX: 0, startY: 0, dragged: false });
  const hint = "Drag the preview or use arrow keys to move it. Tap to switch sides.";

  function move(button: HTMLButtonElement, x: number, y: number) {
    button.style.setProperty("--preview-x", `${x}px`);
    button.style.setProperty("--preview-y", `${y}px`);
  }

  function switchSides(button: HTMLButtonElement) {
    const right = button.parentElement.clientWidth - button.offsetWidth;
    move(button, button.offsetLeft > right / 2 ? 0 : right, button.offsetTop);
  }

  return (
    <div className="previewTravel">
      <button
        type="button" className="previewThumbnail" aria-label={`Snowflake preview. ${hint}`} title={hint}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          const button = event.currentTarget;
          const { left, top } = button.getBoundingClientRect();
          grab.current = { x: event.clientX - left, y: event.clientY - top,
            startX: event.clientX, startY: event.clientY, dragged: false };
          button.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const button = event.currentTarget;
          if (!event.isPrimary || !button.hasPointerCapture(event.pointerId)) return;
          const drag = grab.current;
          if (!drag.dragged && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 4) return;
          drag.dragged = true;
          const { left, top } = button.parentElement.getBoundingClientRect();
          move(button, event.clientX - left - drag.x, event.clientY - top - drag.y);
        }}
        onPointerUp={(event) => {
          if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId) && !grab.current.dragged) {
            switchSides(event.currentTarget);
          }
        }}
        onKeyDown={(event) => {
          const button = event.currentTarget;
          const step = 16;
          switch (event.key) {
            case "ArrowLeft": move(button, button.offsetLeft - step, button.offsetTop); break;
            case "ArrowRight": move(button, button.offsetLeft + step, button.offsetTop); break;
            case "ArrowUp": move(button, button.offsetLeft, button.offsetTop - step); break;
            case "ArrowDown": move(button, button.offsetLeft, button.offsetTop + step); break;
            default: return;
          }
          event.preventDefault();
        }}
        onClick={(event) => {
          if (event.detail === 0) switchSides(event.currentTarget);
        }}
      >
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: previewSvg }} />
      </button>
    </div>
  );
}

export default function EditWorkspace({ children, previewSvg }: { children: ReactNode; previewSvg: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  // Move the portal's host, not its children: the engine owns the SVG and its input listeners.
  const [surface] = useState(() => document.createElement("div"));
  const attachSurface = useCallback((slot: HTMLDivElement | null) => {
    if (slot) slot.appendChild(surface);
  }, [surface]);

  return (
    <>
      <div className="editCanvasShell">
        <div ref={expanded ? null : attachSurface} />
        <button type="button" className="editScreenToggle" title="Enter full screen" aria-label="Enter full screen"
          aria-haspopup="dialog" onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            dialog.current.showModal();
            setExpanded(true);
          }}>
          <svg aria-hidden="true" viewBox="0 0 16 16"><use href={`${svgExpand}#icon`} /></svg>
        </button>
      </div>
      <dialog ref={dialog} className="fullScreenEdit" aria-label="Full screen editor" onClose={() => setExpanded(false)}>
        <div ref={expanded ? attachSurface : null} />
        {expanded && <PreviewThumbnail previewSvg={previewSvg} />}
        <button type="button" className="editScreenToggle" title="Exit full screen" aria-label="Exit full screen"
          onClick={() => dialog.current.close()}>
          <svg aria-hidden="true" viewBox="0 0 16 16"><use href={`${svgCollapse}#icon`} /></svg>
        </button>
      </dialog>
      {createPortal(children, surface)}
    </>
  );
}
