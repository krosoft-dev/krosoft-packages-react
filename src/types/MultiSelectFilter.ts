import type { MultiSelectOption } from "@/components/core/inputs/MultiSelect";

/** Filtre à choix multiple d'une liste, rendu par `MultiSelectFilters`. */
export interface MultiSelectFilter {
  /** Clé du filtre, à reprendre dans `ActiveFilters`. */
  key: string;
  placeholderKey: string;
  options: MultiSelectOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
}
