import React from "react";
import Snowfall from "react-snowfall";
import { AccumulatingSnow } from "./AccumulatingSnow";
import { OVERLAY_STYLE } from "./overlayStyle";
import type { SnowEffectProps } from "./SnowEffectProps";
import { useSnowEffect } from "./useSeasonalEffects";

/** Flocons de neige en décembre, sauf si l'utilisateur les a désactivés. */
export const SnowEffect = ({ storagePrefix, snowPileHeight = 0, snowDuration = 180 }: SnowEffectProps): React.JSX.Element | null => {
  const { isSnowSeason, isSnowEnabled } = useSnowEffect(storagePrefix);

  if (!isSnowSeason || !isSnowEnabled) {
    return null;
  }

  if (snowPileHeight <= 0 || snowDuration <= 0) {
    return <Snowfall style={OVERLAY_STYLE} />;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return null;
  }

  return <AccumulatingSnow key={snowDuration} height={snowPileHeight} duration={snowDuration} />;
};
