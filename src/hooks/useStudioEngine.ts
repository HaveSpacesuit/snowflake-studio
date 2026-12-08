import { useEffect, useRef, useState } from "react";
import { createStudioEngine } from "../studio/StudioEngine.ts";
import { normalizeSnowflakeOptions } from "../snowflake/options.ts";

/**
 * Mounts the imperative Studio engine against the given DOM refs and mirrors its
 * status/history/options/save state into React state. Returns an imperative
 * `engineRef` so toolbar buttons can drive the engine.
 */
export function useStudioEngine({ foldedHostRef, unfoldedHostRef, backgroundCanvasRef }) {
  const engineRef = useRef<ReturnType<typeof createStudioEngine> | null>(null);
  const [status, setStatus] = useState("Ready");
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [activeTool, setActiveTool] = useState("freehand");
  const [circleResizeMode, setCircleResizeMode] = useState(false);
  const [straightCutPending, setStraightCutPending] = useState(false);
  const [options, setOptions] = useState(() => normalizeSnowflakeOptions(null));
  const [canSave, setCanSave] = useState(false);

  useEffect(() => {
    const engine = createStudioEngine({
      foldedHost: foldedHostRef.current,
      unfoldedHost: unfoldedHostRef.current,
      backgroundCanvas: backgroundCanvasRef.current,
      onStatus: setStatus,
      onHistory: setHistory,
      onToolChange: setActiveTool,
      onCircleResizeMode: setCircleResizeMode,
      onStraightCutPending: setStraightCutPending,
      onOptions: setOptions,
      onCanSave: setCanSave
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Refs are stable; the engine is created once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { engineRef, status, setStatus, history, activeTool, circleResizeMode, straightCutPending, options, canSave };
}
