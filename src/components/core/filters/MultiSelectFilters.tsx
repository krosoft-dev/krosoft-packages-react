import { toggleValue } from "@krosoft/core/helpers";
import { MultiSelect } from "@/components/core/inputs/MultiSelect";
import { useKrosoftTranslation } from "@/i18n";
import type { MultiSelectFilter } from "@/types/MultiSelectFilter";

interface MultiSelectFiltersProps {
  filters: MultiSelectFilter[];
}

/** Filtres à choix multiple d'une liste, dans l'ordre de leur déclaration. */
export const MultiSelectFilters = ({ filters }: MultiSelectFiltersProps): React.ReactElement => {
  const { t } = useKrosoftTranslation();

  return (
    <>
      {filters.map(({ key, placeholderKey, options, selected, onChange, searchable, searchPlaceholder, className }) => (
        <MultiSelect
          key={key}
          variant="filter"
          options={options}
          selected={selected}
          onToggle={value => {
            onChange(toggleValue(selected, value));
          }}
          onClear={() => {
            onChange([]);
          }}
          onSelectAll={onChange}
          searchable={searchable}
          searchPlaceholder={searchPlaceholder}
          className={className}
          placeholder={t(placeholderKey)}
        />
      ))}
    </>
  );
};
