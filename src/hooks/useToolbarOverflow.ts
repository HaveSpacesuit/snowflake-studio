import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Detects whether a horizontal row of toolbar buttons no longer has room to
 * show every button on one line. Re-measures buttons on resize so responsive
 * font and padding changes are included. Callers use the result to swap some
 * buttons for a "More" dropdown instead of letting the row wrap onto a
 * second line.
 */
export function useToolbarOverflow(
  containerRef: RefObject<HTMLElement | null>,
  buttonRefs: RefObject<HTMLButtonElement | null>[]
) {
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const checkFit = () => {
      const buttons = buttonRefs.map((ref) => ref.current);
      if (buttons.some((button) => !button)) return;
      // Reveal hidden actions only for this synchronous measurement, before paint.
      const hidden = buttons.map((button) => button.hidden);
      buttons.forEach((button) => { button.hidden = false; });
      const naturalWidth = buttons.reduce((sum, button) => sum + button.getBoundingClientRect().width, 0)
        - (buttons.length - 1);
      buttons.forEach((button, index) => { button.hidden = hidden[index]; });
      // `clientWidth` includes the container's own padding, which isn't available to its children.
      const style = getComputedStyle(container);
      const availableWidth = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setCompact(availableWidth < naturalWidth);
    };

    checkFit();
    const observer = new ResizeObserver(checkFit);
    observer.observe(container);
    window.addEventListener("resize", checkFit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", checkFit);
    };
    // Ref identities are stable for the lifetime of the caller's component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return compact;
}
