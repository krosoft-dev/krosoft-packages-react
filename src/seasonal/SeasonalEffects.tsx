import React from "react";
import { HalloweenEffect } from "./HalloweenEffect";
import { SnowEffect } from "./SnowEffect";
import type { SnowEffectProps } from "./SnowEffectProps";

/**
 * Tous les effets saisonniers, à monter une fois à la racine de l'application.
 *
 * ```tsx
 * import { SeasonalEffects } from "@krosoft/react/seasonal";
 *
 * <SeasonalEffects storagePrefix={import.meta.env.VITE_LOCALSTORAGE_KEY} />
 * ```
 */
export const SeasonalEffects = ({ storagePrefix, snowPileHeight, snowDuration }: SnowEffectProps): React.JSX.Element => (
  <>
    <SnowEffect storagePrefix={storagePrefix} snowPileHeight={snowPileHeight} snowDuration={snowDuration} />
    <HalloweenEffect storagePrefix={storagePrefix} />
  </>
);
