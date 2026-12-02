import type { SeasonalEffectProps } from "./SeasonalEffectProps";

export interface SnowEffectProps extends SeasonalEffectProps {
  /** Hauteur maximale en px de la neige accumulée en bas de l'écran (ex. 20 ou 44). À 0 (défaut), la neige tombe sans s'accumuler ni s'arrêter. */
  snowPileHeight?: number;
  /** Durée en secondes de la chute avant la fonte, quand `snowPileHeight` est renseigné. */
  snowDuration?: number;
}
