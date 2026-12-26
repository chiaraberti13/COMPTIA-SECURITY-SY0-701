import { useEffect, useState } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";
import { useLang } from "../i18n";

/**
 * Floating scroll dock: jump to the top or the bottom of the scrollable region.
 * Each button appears only when it would do something — "top" once scrolled a
 * screen or so, "bottom" while a screenful remains below — so a short page shows
 * neither. Works whether the window scrolls or an inner container does: pass the
 * container's selector as `scroller`; with none the document is used (the
 * default here, since the whole page scrolls). Smooth scroll honours prefers-reduced-motion;
 * 44px targets and a safe-area offset keep it usable on phones; hidden when
 * printing. Shared, identical pattern across the ecosystem apps.
 */
export default function ScrollDock({ scroller }: { scroller?: string } = {}) {
  const { t } = useLang();
  const [canUp, setCanUp] = useState(false);
  const [canDown, setCanDown] = useState(false);
  const getEl = (): HTMLElement | null =>
    (scroller ? (document.querySelector(scroller) as HTMLElement | null) : null) ??
    (document.scrollingElement as HTMLElement | null) ??
    document.documentElement;
  useEffect(() => {
    const update = () => {
      const el = getEl();
      if (!el) return;
      const max = el.scrollHeight - el.clientHeight;
      setCanUp(el.scrollTop > 600);
      setCanDown(max - el.scrollTop > 600);
    };
    update();
    // Capture phase catches scrolls from an inner container too (scroll does not bubble).
    document.addEventListener("scroll", update, true);
    window.addEventListener("resize", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(document.documentElement);
    return () => {
      document.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      ro?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scroller]);
  if (!canUp && !canDown) return null;
  const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const topLabel = t("a11y.scrollTop");
  const bottomLabel = t("a11y.scrollBottom");
  const to = (top: number) => getEl()?.scrollTo({ top, behavior });
  return (
    <div className="scroll-dock" id="scroll_dock">
      {canUp && (
        <button
          type="button"
          className="ds-btn ds-btn-primary scroll-dock-btn"
          aria-label={topLabel}
          title={topLabel}
          onClick={() => to(0)}
        >
          <ArrowUp className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
      {canDown && (
        <button
          type="button"
          className="ds-btn ds-btn-primary scroll-dock-btn"
          aria-label={bottomLabel}
          title={bottomLabel}
          onClick={() => to(getEl()?.scrollHeight ?? 0)}
        >
          <ArrowDown className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
