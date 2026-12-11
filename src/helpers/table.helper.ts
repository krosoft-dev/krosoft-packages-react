import type { FixedColumnOffset } from "@/hooks/ui/useFixedColumns";
import type { DataTableColumn, DataTableColumnVisibilityStorage } from "@/types";
import type React from "react";

/* -------------------------------------------------------------------------- */
/* Alignement des colonnes                                                     */
/* -------------------------------------------------------------------------- */

export type ColumnAlignment = "left" | "center" | "right";

const ALIGNMENT_CLASSES: Record<ColumnAlignment, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * Alignement horizontal d'une colonne, en-tête compris.
 *
 * `align` sur le `DataTableColumn` fait autorité. À défaut, l'alignement est déduit de `className` :
 * poser `text-right` sur une colonne de nombres est le réflexe naturel, et l'en-tête doit suivre
 * ses cellules sans qu'on ait à le déclarer deux fois.
 */
export function getColumnAlignment<T>(column: DataTableColumn<T>): ColumnAlignment {
  if (column.align !== undefined) return column.align;

  const classes = (column.className ?? "").split(/\s+/);
  if (classes.includes("text-right")) return "right";
  if (classes.includes("text-center")) return "center";
  return "left";
}

/** Classe d'alignement à poser sur la cellule, quand elle ne vient pas déjà de `className`. */
export function getAlignmentClass(alignment: ColumnAlignment): string {
  return ALIGNMENT_CLASSES[alignment];
}

/* -------------------------------------------------------------------------- */
/* Colonnes figées (sélection / actions)                                       */
/* -------------------------------------------------------------------------- */

/** Clés internes des deux colonnes qui n'ont pas de `DataTableColumn` : la sélection et les actions. */
export const SELECTION_COLUMN_KEY = "__selection__";
export const ACTIONS_COLUMN_KEY = "__actions__";

const edgeBorder: Record<"left" | "right", string> = {
  left: "border-r border-border",
  right: "border-l border-border",
};

// Ombre peinte hors de la cellule, côté zone qui défile, dans le pseudo-élément `::after`.
const edgeShadow: Record<"left" | "right", string> = {
  left: "after:left-full after:bg-gradient-to-r",
  right: "after:right-full after:bg-gradient-to-l",
};

export interface FixedCellProps {
  className: string;
  style: React.CSSProperties;
}

/**
 * Classes et style d'une cellule figée, à appliquer aussi bien au `th` qu'au `td` de la colonne.
 *
 * Une cellule figée sort du flux de défilement : le reste de la ligne passe dessous, elle doit
 * donc peindre son propre fond. Les fonds du tableau étant translucides (teinte de l'en-tête,
 * survol de ligne), ils sont rejoués dans un calque `::before` posé sur un fond opaque, sinon la
 * colonne figée serait plus claire ou plus foncée que les colonnes qui défilent.
 */
export function getFixedCellProps(offset: FixedColumnOffset | undefined, variant: "header" | "body"): FixedCellProps {
  // `relative` reste nécessaire hors colonne figée : la poignée de redimensionnement et les
  // rendus de cellule personnalisés se positionnent par rapport à la cellule.
  if (offset === undefined) return { className: "relative", style: {} };

  const isHeader = variant === "header";

  return {
    className: [
      "sticky bg-card",
      // L'en-tête doit passer au-dessus des cellules figées du corps quand elles se croisent.
      isHeader ? "z-20" : "z-10",
      "before:absolute before:inset-0 before:-z-10 before:pointer-events-none",
      isHeader ? "before:bg-muted/50" : "group-hover:before:bg-muted/50",
      // Séparation posée du seul côté qui donne sur la zone qui défile. L'ombre ne s'ajoute que
      // quand du contenu passe dessous : seule, la bordure s'y perd, surtout en thème sombre.
      offset.isEdge
        ? [
            edgeBorder[offset.side],
            edgeShadow[offset.side],
            "after:absolute after:inset-y-0 after:w-2 after:pointer-events-none after:transition-opacity",
            "after:from-black/10 after:to-transparent dark:after:from-black/50",
            offset.hasContentUnder ? "after:opacity-100" : "after:opacity-0",
          ].join(" ")
        : "",
    ]
      .filter(Boolean)
      .join(" "),
    style: offset.side === "left" ? { left: offset.offset } : { right: offset.offset },
  };
}

/* -------------------------------------------------------------------------- */
/* Stockage navigateur de la visibilité des colonnes                           */
/* -------------------------------------------------------------------------- */

/**
 * Adaptateur `localStorage` pour `config.columnVisibilityStorage`.
 *
 * La clé doit être propre à chaque tableau (ex. `"factures.colonnes"`), sinon deux tableaux
 * partageraient leurs réglages. Une valeur illisible (JSON invalide, stockage bloqué, rendu côté
 * serveur) est ignorée et le tableau retombe sur ses colonnes par défaut ; une écriture refusée
 * (quota, navigation privée) laisse le choix appliqué pour la session en cours.
 */
export function localStorageColumnVisibility(key: string): DataTableColumnVisibilityStorage {
  return {
    read: () => {
      if (typeof window === "undefined") {
        return undefined;
      }
      try {
        const raw = window.localStorage.getItem(key);
        if (raw === null) {
          return undefined;
        }
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
          return undefined;
        }
        return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"));
      } catch {
        return undefined;
      }
    },
    write: state => {
      if (typeof window === "undefined") {
        return;
      }
      try {
        window.localStorage.setItem(key, JSON.stringify(state));
      } catch {
        // Stockage plein ou bloqué : le choix ne survivra simplement pas au rechargement.
      }
    },
  };
}
