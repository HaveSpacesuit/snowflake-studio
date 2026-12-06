import { useEffect, useRef, useState } from "react";
import svgDismiss from "@stratakit/icons/dismiss.svg";
import { QUICK_DEMO_SEEN_KEY } from "../constants.ts";
import { useDialogFocus } from "../hooks/useDialogFocus.ts";
import type { PrintPaperSize } from "../print/config.ts";
import type { createQuickDemo } from "../studio/quickDemo.ts";
import { PrintSheetPreview } from "./PrintSheet.tsx";

const steps = [
  {
    title: "Make a cut",
    description: "Draw a line across the folded paper, just like cutting through it with scissors. Start and end outside the paper's edges."
  },
  {
    title: "Watch it unfold",
    description: "Keep making cuts, and you'll see your snowflake take shape in the preview in real time."
  },
  {
    title: "Print the instructions",
    description: "Click print instructions to bring your snowflake to life!"
  }
];

type QuickDemoProps = {
  example: ReturnType<typeof createQuickDemo> | null;
  paperSize: PrintPaperSize;
  onStart: () => void;
  onClose: () => void;
};

export default function QuickDemo({ example, paperSize, onStart, onClose }: QuickDemoProps) {
  const [step, setStep] = useState(0);
  const launcher = useRef<HTMLButtonElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const open = example !== null;
  const ref = useDialogFocus(open);

  const start = () => {
    setStep(0);
    onStart();
  };

  // Open by itself for visitors who have not seen the demo. If storage is blocked, skip
  // auto-opening rather than showing it on every load.
  useEffect(() => {
    try {
      if (localStorage.getItem(QUICK_DEMO_SEEN_KEY) !== null) return;
    } catch (error) {
      console.warn("Cannot check whether the quick demo was seen in this browser.", error);
      return;
    }
    // Focus the launcher first so closing the dialog returns focus there.
    launcher.current?.focus();
    start();
  }, []);

  // Remember the demo only once it has actually been shown.
  useEffect(() => {
    if (!open || ref.current.open) return;
    ref.current.showModal();
    try {
      localStorage.setItem(QUICK_DEMO_SEEN_KEY, "1");
    } catch (error) {
      console.warn("Cannot remember the quick demo in this browser.", error);
    }
  }, [open, ref]);

  useEffect(() => {
    if (open) primary.current?.focus();
  }, [open, step]);

  return (
    <>
      <p className="subtitle">Make cuts on the folded snowflake. Begin and end on edges. Have fun!</p>
      <button type="button" ref={launcher} className="helpButton" aria-haspopup="dialog" onClick={start}>Quick demo</button>

      <dialog ref={ref} className="helpModal demoModal" aria-labelledby="demoTitle"
        onClose={onClose} onKeyDown={(event) => event.stopPropagation()}>
        {example && <form method="dialog" className="helpModalContent">
          <div className="helpModalHeader">
            <h2 id="demoTitle">Make a paper snowflake</h2>
            <button type="submit" className="demoClose" aria-label="Close demo">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <use href={`${svgDismiss}#icon-large`} />
              </svg>
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <p className="demoStep">Step {step + 1} of {steps.length}</p>
            <h3>{steps[step].title}</h3>
            <p className="helpLead">{steps[step].description}</p>
          </div>
          {step === 2 ? (
            <PrintSheetPreview paperSize={paperSize} paperGeom={example.paperGeom}
              previewSvg={example.previewSvg} sideCount={example.sideCount} />
          ) : <div className="demoStage">
            <figure>
              <figcaption>Edit</figcaption>
              <svg viewBox="90 78 210 390" aria-hidden="true">
                <g transform="rotate(-30 260 260)">
                  <path d={step === 0 ? example.basePath : example.cutPath} fill="white" />
                  {step === 0 && <polyline className="demoStroke" points={example.strokePoints} pathLength="1" />}
                </g>
              </svg>
            </figure>
            {step === 1 && <figure>
              <figcaption>Preview</figcaption>
              <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: example.previewSvg }} />
            </figure>}
          </div>}
          <div className="demoActions">
            {step < 2
              ? <button key="next" type="button" ref={primary} className="demoPrimary" onClick={() => setStep(step + 1)}>Next</button>
              : <button key="get-started" type="submit" ref={primary} className="demoPrimary">Get started</button>}
          </div>
        </form>}
      </dialog>
    </>
  );
}
