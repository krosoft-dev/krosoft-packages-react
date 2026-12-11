import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Indique si l'élément est plus étroit que `maxWidth` pixels, en suivant ses redimensionnements.
 *
 * Mesure le conteneur et non la fenêtre : un même composant peut vivre en pleine page, dans un
 * dialog ou un panneau latéral. Un élément non mesurable (masqué, ou rendu dans jsdom) n'est pas
 * considéré comme étroit.
 */
export function useNarrowContainer(ref: RefObject<HTMLElement | null>, maxWidth: number): boolean {
  const [isNarrow, setIsNarrow] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const update = (): void => {
      const width = element.clientWidth;
      setIsNarrow(width > 0 && width < maxWidth);
    };

    update();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [ref, maxWidth]);

  return isNarrow;
}
