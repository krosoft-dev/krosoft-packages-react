import React, { useEffect, useRef } from "react";
import { OVERLAY_STYLE } from "./overlayStyle";
import { SNOW_PILE_PATH } from "./snowPilePath";

interface SnowPileProps {
  /** Hauteur maximale en px. */
  height: number;
  /** Durée de l'accumulation, en millisecondes. */
  growMs: number;
  /** Durée de la fonte, en millisecondes. */
  meltMs: number;
  onMelted: () => void;
}

/** Neige au sol : monte progressivement, puis fond et prévient le parent. */
export const SnowPile = ({ height, growMs, meltMs, onMelted }: SnowPileProps): React.JSX.Element => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const animation = ref.current?.animate(
      [
        { transform: "scaleY(0)", easing: "ease-out" },
        { transform: "scaleY(1)", easing: "ease-in-out", offset: growMs / (growMs + meltMs) },
        { transform: "scaleY(0)" },
      ],
      { duration: growMs + meltMs, fill: "both" },
    );
    animation?.addEventListener("finish", onMelted);
    return () => {
      animation?.removeEventListener("finish", onMelted);
      animation?.cancel();
    };
  }, [growMs, meltMs, onMelted]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      data-testid="snow-pile"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="text-blue-200 dark:text-indigo-100"
      style={{ ...OVERLAY_STYLE, top: "auto", bottom: 0, height, opacity: 0.85, transformOrigin: "bottom" }}
    >
      <path d={SNOW_PILE_PATH} fill="currentColor" />
    </svg>
  );
};
