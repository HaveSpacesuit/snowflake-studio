import { useEffect, useRef, useState } from "react";
import BackgroundCanvas from "./components/BackgroundCanvas.tsx";
import SiteNav from "./components/SiteNav.tsx";
import EditPanel from "./components/EditPanel.tsx";
import PreviewPanel from "./components/PreviewPanel.tsx";
import HelpModal from "./components/HelpModal.tsx";
import OptionsModal from "./components/OptionsModal.tsx";
import ConfirmDialog from "./components/ConfirmDialog.tsx";
import PrintSheet from "./components/PrintSheet.tsx";
import QuickDemo from "./components/QuickDemo.tsx";
import { useStudioEngine } from "./hooks/useStudioEngine.ts";
import { DEFAULT_PRINT_PAPER_SIZE, PRINT_CONFIG, type PrintPaperSize } from "./print/config.ts";
import { createQuickDemo } from "./studio/quickDemo.ts";

/** The Studio editor page: draw folded cuts and preview the unfolded snowflake. */
export default function App() {
  const foldedHostRef = useRef(null);
  const unfoldedHostRef = useRef(null);
  const backgroundCanvasRef = useRef(null);

  const { engineRef, status, setStatus, history, activeTool, circleResizeMode, straightCutPending, options, canSave } = useStudioEngine({
    foldedHostRef,
    unfoldedHostRef,
    backgroundCanvasRef
  });

  const [helpOpen, setHelpOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [newConfirmOpen, setNewConfirmOpen] = useState(false);
  const [paperSize, setPaperSize] = useState<PrintPaperSize>(DEFAULT_PRINT_PAPER_SIZE);
  const [example, setExample] = useState<ReturnType<typeof createQuickDemo> | null>(null);
  const [printTarget, setPrintTarget] = useState<{ paperGeom: number[][][][]; previewSvg: string } | null>(null);
  useEffect(() => {
    const engine = engineRef.current;
    if (engine) setPrintTarget({ paperGeom: engine.getPaperGeom(), previewSvg: engine.getPrintPreviewSvgString() });
  }, [engineRef, history, options]);
  const sheet = example ?? printTarget;
  const printInstructions = () => window.print();

  const handleNew = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.hasChanges()) setNewConfirmOpen(true);
    else engine.reset();
  };

  const resolveNew = (confirmed) => {
    setNewConfirmOpen(false);
    if (confirmed) engineRef.current?.reset();
  };

  return (
    <>
      <BackgroundCanvas ref={backgroundCanvasRef} />
      <main>
        <h1>Snowflake Studio</h1>
        <SiteNav current="studio" />
        <div className="subtitleRow studioIntro">
          <QuickDemo example={example} paperSize={paperSize} onStart={() => setExample(createQuickDemo())}
            onClose={() => setExample(null)} />
          <button
            id="helpBtn"
            className="helpButton"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setHelpOpen(true)}
          >
            How to use
          </button>
        </div>

        <section className="views">
          <EditPanel
            hostRef={foldedHostRef}
            previewSvg={printTarget?.previewSvg ?? ""}
            activeTool={activeTool}
            circleResizeMode={circleResizeMode}
            straightCutPending={straightCutPending}
            onCancelStraightCut={() => engineRef.current?.cancelStraightCut()}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            onSelectTool={(toolId) => engineRef.current?.setActiveTool(toolId)}
            onToggleCircleResize={() => engineRef.current?.toggleCircleResizeMode()}
            onNew={handleNew}
            onUndo={() => engineRef.current?.undo()}
            onRedo={() => engineRef.current?.redo()}
            onRandomCut={() => engineRef.current?.randomCut()}
          />
          <PreviewPanel
            hostRef={unfoldedHostRef}
            canSave={canSave}
            canPrint={options.sideCount === PRINT_CONFIG.supportedSideCount}
            onSave={() => engineRef.current?.saveToCollection()}
            onExport={() => engineRef.current?.exportSvg()}
            onOptions={() => setOptionsOpen(true)}
            onPrint={printInstructions}
          />
        </section>

        <p id="status" className="statusBar">{status}</p>
      </main>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <OptionsModal
        open={optionsOpen}
        options={options}
        engineRef={engineRef}
        onStatus={setStatus}
        onClose={() => setOptionsOpen(false)}
        paperSize={paperSize}
        onPaperSizeChange={setPaperSize}
      />
      <ConfirmDialog
        open={newConfirmOpen}
        title="Start a new snowflake?"
        message="Your current cuts will be cleared. This cannot be undone."
        confirmLabel="Start new"
        cancelLabel="Keep editing"
        onResolve={resolveNew}
      />
      <PrintSheet sheetRef={null} paperSize={paperSize} paperGeom={sheet?.paperGeom ?? null}
        previewSvg={sheet?.previewSvg ?? ""} sideCount={example?.sideCount ?? options.sideCount} />
    </>
  );
}
