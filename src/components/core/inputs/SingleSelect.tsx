import { useKrosoftTranslation } from "@/i18n";
import React, { useMemo, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  controlFilterWidthClass,
  controlTriggerClass,
} from "@/components/ui";
import { ClearableTrigger } from "@/components/ui/clearable-trigger";
import { cn } from "@/helpers/tailwind.helper";
import type { SelectOption } from "@krosoft/core/types";
import { renderOptionThumbnail, useOptionWindow } from "./select.helper";

export interface SingleSelectOption extends SelectOption {
  /** Texte secondaire affiché en gris à côté du libellé (ex. le groupe d'un tenant). Inclus dans la recherche (mode `searchable`). */
  description?: string;
  /** Option visible mais non sélectionnable : grisée, ignorée par le clic et par la navigation clavier. */
  disabled?: boolean;
  /** Vignette affichée avant le libellé. Définie (URL) → image ; définie à `null`/`""` → placeholder gris ; absente → pas de vignette. */
  imageUrl?: string | null;
}

/**
 * Les props non reconnues (et la `ref`) sont relayées au bouton du trigger, dans les deux modes : c'est ce
 * qui permet à un `<FormControl>` (Slot) d'y poser `id`, `aria-describedby` et `aria-invalid`, et donc de
 * raccrocher le champ à son libellé et à son message d'erreur. Sous React 19 `ref` est une prop ordinaire,
 * elle voyage donc dans le spread : pas besoin de `forwardRef` (voir aussi `MultiSelect`).
 */
interface SingleSelectProps extends Omit<React.ComponentProps<"button">, "children" | "disabled" | "onChange" | "value"> {
  options?: SingleSelectOption[];
  value: string | undefined;
  onChange: (value: string) => void;
  onClear?: () => void;
  /** Active la recherche : rend un panneau filtrable (aligné visuellement sur `MultiSelect`) au lieu du select simple (Radix). */
  searchable?: boolean;
  /** Mode `searchable` : propose de créer une option quand la saisie ne correspond à aucun libellé existant. */
  onCreate?: (label: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  createLabel?: (search: string) => string;
  disabled?: boolean;
  /**
   * Mode `searchable` : panneau rendu en modal (défaut, comme le `Select`). À laisser tel quel dans une boîte de
   * dialogue : sans ça, le `Dialog` neutralise les clics sur le panneau porté dans le portail.
   */
  modal?: boolean;
  /**
   * `"input"` : contrôle de formulaire pleine largeur.
   * `"filter"` : le même contrôle, dimensionné pour une barre de filtres
   * (`controlFilterWidthClass`) plutôt que pour la largeur d'un champ de formulaire.
   */
  variant?: "input" | "filter";
  className?: string;
}

export const SingleSelect = ({
  options = [],
  value,
  onChange,
  onClear,
  searchable = false,
  onCreate,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  createLabel,
  disabled = false,
  modal = true,
  variant = "input",
  className,
  ...triggerProps
}: SingleSelectProps): React.ReactElement => {
  const { t } = useKrosoftTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filterWidth = variant === "filter" ? controlFilterWidthClass : undefined;
  const containerWidth = variant === "filter" ? "md:w-auto" : undefined;

  const hasValue = value !== undefined && value !== "";
  const showClear = onClear !== undefined && hasValue && !disabled;
  const selectedOption = useMemo(() => (hasValue ? options.find(o => o.value === value) : undefined), [hasValue, options, value]);
  const selectedLabel = hasValue ? (selectedOption?.label ?? value) : undefined;

  // Filtrage manuel (au lieu du filtre interne de cmdk) : indispensable au fenêtrage des longues listes.
  // Calculé avant le retour anticipé du mode simple pour respecter l'ordre des hooks.
  const trimmedSearch = search.trim();
  const filteredOptions = useMemo(() => {
    if (trimmedSearch === "") {
      return options;
    }
    const q = trimmedSearch.toLowerCase();
    return options.filter(o => `${o.label} ${o.description ?? ""}`.toLowerCase().includes(q));
  }, [options, trimmedSearch]);
  const { listRef, virtualized, startIndex, endIndex, padTop, padBottom, onScroll, resetScroll } = useOptionWindow(
    open,
    filteredOptions.length,
    options.some(o => o.imageUrl !== undefined),
  );
  const visibleOptions = virtualized ? filteredOptions.slice(startIndex, endIndex) : filteredOptions;

  // --- Mode simple : select Radix (pas de recherche) ---
  if (!searchable) {
    return (
      <Select value={value ?? ""} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          {...triggerProps}
          className={cn(!hasValue && "text-muted-foreground", filterWidth, className)}
          containerClassName={containerWidth}
          showClear={showClear}
          onClear={
            onClear !== undefined
              ? () => {
                  onClear();
                }
              : undefined
          }
        >
          <SelectValue placeholder={placeholder ?? t("select.placeholder")} />
        </SelectTrigger>
        <SelectContent>
          {options.map(option => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              <span className="flex min-w-0 items-center">
                {renderOptionThumbnail(option.imageUrl, "mr-2")}
                {option.color !== undefined && <span className="mr-2 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />}
                <span className="truncate">{option.label}</span>
                {option.description !== undefined && <span className="ml-1 truncate text-muted-foreground">({option.description})</span>}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  // --- Mode searchable : combobox cmdk (nav clavier ↑/↓ + Entrée) restylé pour matcher MultiSelect ---
  const canCreate = onCreate !== undefined && trimmedSearch !== "" && !options.some(o => o.label.toLowerCase() === trimmedSearch.toLowerCase());

  const handleOpenChange = (isOpen: boolean): void => {
    setOpen(isOpen);
    if (isOpen) {
      resetScroll();
    } else {
      setSearch("");
    }
  };

  // Filtrer remet la fenêtre en haut : la liste change de contenu, l'ancien scroll n'a plus de sens.
  const handleSearchChange = (next: string): void => {
    setSearch(next);
    resetScroll();
  };

  const handleSelect = (optionValue: string): void => {
    onChange(optionValue);
    handleOpenChange(false);
  };

  const handleCreate = (): void => {
    onCreate?.(trimmedSearch);
    handleOpenChange(false);
  };

  const trigger = (
    <PopoverTrigger asChild>
      <button
        {...triggerProps}
        type="button"
        role="combobox"
        aria-expanded={open}
        disabled={disabled}
        className={cn(
          controlTriggerClass,
          "w-full",
          filterWidth,
          "data-[state=open]:ring-2 data-[state=open]:ring-ring data-[state=open]:ring-offset-2",
          !hasValue && "text-muted-foreground",
          className,
        )}
      >
        {/* Marges explicites plutôt qu'un `gap` : `controlTriggerClass` applique `line-clamp-1`
              à ce span, ce qui le passe en `-webkit-box` et neutralise la mise en page flex. */}
        {/* `div` (et non `span`) : `controlTriggerClass` applique `[&>span]:line-clamp-1`, qui passe un
              `span` direct en `-webkit-box` vertical et empilerait la vignette au-dessus du libellé. */}
        <div className="flex min-w-0 items-center truncate">
          {renderOptionThumbnail(selectedOption?.imageUrl, "mr-2 h-6 w-8")}
          {selectedOption?.color && <span className="mr-2 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: selectedOption.color }} />}
          <span className="truncate">{selectedLabel ?? placeholder ?? t("select.placeholder")}</span>
          {selectedOption?.description !== undefined && <span className="ml-1 truncate text-muted-foreground">({selectedOption.description})</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {showClear && <span className="size-4" />}
          <ChevronDownIcon className={cn("size-4 shrink-0 opacity-50 transition-transform", open && "rotate-180")} />
        </div>
      </button>
    </PopoverTrigger>
  );

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal={modal}>
      {onClear !== undefined ? (
        <ClearableTrigger
          clearLabel={t("select.clear")}
          showClear={showClear}
          onClear={() => {
            onClear();
          }}
          className={containerWidth}
        >
          {trigger}
        </ClearableTrigger>
      ) : (
        trigger
      )}

      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        {/* Primitives cmdk (nav clavier) restylées à l'identique de MultiSelect. Le filtrage ne porte
            que sur les mots-clés : la `value` d'un item est son identifiant (souvent un GUID). */}
        {/* `shouldFilter={false}` : filtrage manuel (`filteredOptions`), nécessaire au fenêtrage. */}
        <CommandPrimitive shouldFilter={false} className="flex flex-col">
          <div className="border-b border-border p-2">
            <div className="relative">
              <SearchIcon className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <CommandPrimitive.Input
                value={search}
                onValueChange={handleSearchChange}
                placeholder={searchPlaceholder ?? t("search.placeholder")}
                className="w-full rounded-control bg-muted/50 py-1.5 pl-7 pr-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-ring"
                autoFocus
              />
            </div>
          </div>
          <CommandPrimitive.List
            ref={listRef}
            onScroll={onScroll}
            className={cn(
              "flex flex-col max-h-56 overflow-y-auto overflow-x-hidden p-1.5 scrollbar-thin scrollbar-thumb-rounded scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted-foreground/20 [&::-webkit-scrollbar-track]:bg-transparent",
              !virtualized && "gap-0.5",
            )}
          >
            {filteredOptions.length === 0 && !canCreate && (
              <div className="px-2 py-3 text-center text-xs text-muted-foreground">{emptyLabel ?? t("states.noResult")}</div>
            )}
            {padTop > 0 && <div aria-hidden style={{ height: padTop }} />}
            {/* cmdk pose toujours l'attribut `data-disabled` (`"true"` ou `"false"`) : cibler la valeur,
                sinon le style grisé s'appliquerait à tous les items. */}
            {visibleOptions.map(option => (
              <CommandPrimitive.Item
                key={option.value}
                value={option.value}
                keywords={[option.label, option.description ?? ""]}
                disabled={option.disabled}
                onSelect={() => {
                  handleSelect(option.value);
                }}
                className="flex min-w-0 items-center gap-2 rounded-md px-2 py-2 text-sm cursor-pointer transition-colors data-[selected=true]:bg-muted data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50"
              >
                {renderOptionThumbnail(option.imageUrl)}
                {option.color && <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />}
                {/* Libellés longs tronqués (ellipsis) plutôt que de forcer un défilement horizontal du panneau. */}
                <span className="min-w-0 flex-1 truncate" title={option.label}>
                  {option.label}
                </span>
                {option.description !== undefined && <span className="shrink-0 truncate text-muted-foreground">({option.description})</span>}
                {/* Coche en fin de ligne : le contenu (vignette/libellé) reste aligné à gauche même sans sélection. */}
                <CheckIcon className={cn("ml-auto size-4 shrink-0", value === option.value ? "opacity-100" : "opacity-0")} />
              </CommandPrimitive.Item>
            ))}
            {padBottom > 0 && <div aria-hidden style={{ height: padBottom }} />}
            {canCreate && (
              <CommandPrimitive.Item
                forceMount
                value="__create__"
                onSelect={handleCreate}
                className="flex min-w-0 items-center gap-2.5 rounded-md px-2 py-2 text-sm cursor-pointer transition-colors data-[selected=true]:bg-muted"
              >
                <PlusIcon className="size-4 shrink-0" />
                <span className="truncate">{createLabel ? createLabel(trimmedSearch) : t("select.create", { search: trimmedSearch })}</span>
              </CommandPrimitive.Item>
            )}
          </CommandPrimitive.List>
        </CommandPrimitive>
      </PopoverContent>
    </Popover>
  );
};
