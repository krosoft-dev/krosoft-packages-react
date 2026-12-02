import React, { useCallback, useEffect, useState } from "react";
import Snowfall from "react-snowfall";
import { OVERLAY_STYLE } from "./overlayStyle";
import { SnowPile } from "./SnowPile";

const MELT_RATIO = 0.75;

interface AccumulatingSnowProps {
  /** Hauteur maximale en px. */
  height: number;
  /** Durée de la chute, en secondes. */
  duration: number;
}

/** Neige qui tombe pendant `duration`, s'accumule en bas de l'écran, puis fond et disparaît. */
export const AccumulatingSnow = ({ height, duration }: AccumulatingSnowProps): React.JSX.Element | null => {
  const growMs = duration * 1000;
  const [phase, setPhase] = useState<"snowing" | "melting" | "melted">("snowing");
  const handleMelted = useCallback(() => {
    setPhase("melted");
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setPhase(current => (current === "snowing" ? "melting" : current));
    }, growMs);
    return () => {
      clearTimeout(timeout);
    };
  }, [growMs]);

  if (phase === "melted") {
    return null;
  }

  return (
    <>
      <Snowfall style={{ ...OVERLAY_STYLE, opacity: phase === "snowing" ? 1 : 0, transition: "opacity 4s" }} />
      <SnowPile height={height} growMs={growMs} meltMs={growMs * MELT_RATIO} onMelted={handleMelted} />
    </>
  );
};
