const POINT_COUNT = 240;

const duneHeight = (ratio: number): number => 0.66 + 0.18 * Math.sin(ratio * 15.6 + 1) + 0.11 * Math.sin(ratio * 41 + 2) + 0.05 * Math.sin(ratio * 97);

const points = Array.from({ length: POINT_COUNT + 1 }, (_, index) => {
  const ratio = index / POINT_COUNT;
  return `L${(ratio * 100).toFixed(2)} ${(100 - duneHeight(ratio) * 100).toFixed(2)}`;
});

/** Silhouette des dunes dans un viewBox 100 × 100, étirée à la taille de l'écran. */
export const SNOW_PILE_PATH = `M0 100 ${points.join(" ")} L100 100 Z`;
