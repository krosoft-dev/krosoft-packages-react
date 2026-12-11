import { pageDefault, pageSizeDefault, searchDebounceMs } from "@/constants";
import type { PaginationQuery, PaginationResult, SortOption } from "@krosoft/core/types";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebounce } from "./useDebounce";

type SortDirection = "asc" | "desc";

type TableState = {
  page: number;
  search: string;
  sortField: string;
  sortDirection: SortDirection;
};

/** Paramètres d'URL écrits par `useTable`, à passer à `AppTabs.resetParamsOnChange` quand chaque onglet porte sa propre table. */
export const TABLE_URL_PARAMS = ["page", "search", "sortField", "sortDirection"] as const;

type TableUrlParams = Record<(typeof TABLE_URL_PARAMS)[number], string | null>;

type TableDefaults = {
  sortField: string;
  sortDirection: SortDirection;
};

const readTableState = (searchParams: URLSearchParams, defaults: TableDefaults): TableState => ({
  page: parseInt(searchParams.get("page") || pageDefault.toString(), 10),
  search: searchParams.get("search") || "",
  sortField: searchParams.get("sortField") || defaults.sortField,
  sortDirection: (searchParams.get("sortDirection") as SortDirection | null) || defaults.sortDirection,
});

const toTableUrlParams = (state: TableState, defaults: TableDefaults): TableUrlParams => ({
  page: state.page === pageDefault ? null : state.page.toString(),
  search: state.search.trim() || null,
  sortField: state.sortField && state.sortField !== defaults.sortField ? state.sortField : null,
  sortDirection: state.sortDirection !== defaults.sortDirection ? state.sortDirection : null,
});

const areSameTableUrlParams = (left: TableUrlParams | null, right: TableUrlParams): boolean =>
  left !== null &&
  left.page === right.page &&
  left.search === right.search &&
  left.sortField === right.sortField &&
  left.sortDirection === right.sortDirection;

interface UseTableProps<TQueryParams, TResult> {
  queryKey: string[];
  queryFn: (queryParams: TQueryParams, sortOptions: SortOption[]) => Promise<PaginationResult<TResult>>;
  defaultSortField?: string;
  defaultSortDirection?: "asc" | "desc";
  /** Taille de page initiale (par défaut `pageSizeDefault`). */
  defaultPageSize?: number;
  additionalQueryParams?: Partial<TQueryParams>;
  enabled?: boolean;
  /** Paramètres d'URL propres à la table (filtres métier) à effacer lors d'une réinitialisation. */
  resetUrlParams?: string[];
  onResetFilters?: () => void;
}

export const useTable = <TQueryParams extends PaginationQuery, TResult>({
  queryKey: baseQueryKey,
  queryFn,
  defaultSortField = "",
  defaultSortDirection = "asc",
  defaultPageSize = pageSizeDefault,
  additionalQueryParams = {},
  resetUrlParams = [],
  onResetFilters = () => {},
  enabled = true,
}: UseTableProps<TQueryParams, TResult>) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const defaults = useMemo<TableDefaults>(
    () => ({ sortField: defaultSortField, sortDirection: defaultSortDirection }),
    [defaultSortField, defaultSortDirection],
  );
  const [initialState] = useState(() => readTableState(searchParams, defaults));

  const [pageNumber, setPageNumber] = useState(initialState.page);
  const [pageSize, setPageSizeState] = useState(defaultPageSize);

  // Changer la taille de page repart de la première page : conserver la page courante
  // pourrait pointer au-delà de la dernière page du nouveau découpage.
  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPageNumber(pageDefault);
  }, []);
  const [search, setSearch] = useState(initialState.search);
  const [sortField, setSortField] = useState(initialState.sortField);
  const [sortDirection, setSortDirection] = useState<SortDirection>(initialState.sortDirection);

  // `search` alimente l'input et reste donc immédiat ; seule la valeur débouncée déclenche
  // la requête, la synchronisation d'URL et le retour à la première page.
  const [debouncedSearch, flushSearch] = useDebounce(search, searchDebounceMs);

  // Track previous search to detect changes
  const prevSearchRef = useRef(debouncedSearch);

  // Reset page to 1 when search changes
  useEffect(() => {
    if (prevSearchRef.current !== debouncedSearch && pageNumber !== pageDefault) {
      setPageNumber(pageDefault);
    }
    prevSearchRef.current = debouncedSearch;
  }, [debouncedSearch, pageNumber]);

  // Paramètres d'URL correspondant au dernier état synchronisé (écrit par la table ou relu depuis l'URL).
  const syncedUrlParamsRef = useRef<TableUrlParams | null>(null);

  // N'écrit que si l'état a changé depuis la dernière synchro : sinon un changement d'URL venu de l'extérieur
  // (lien vers la page courante, retour arrière) serait écrasé par l'état encore périmé.
  useEffect(() => {
    const target = toTableUrlParams({ page: pageNumber, search: debouncedSearch, sortField, sortDirection }, defaults);
    if (areSameTableUrlParams(syncedUrlParamsRef.current, target)) {
      return;
    }
    syncedUrlParamsRef.current = target;
    setSearchParams(
      params => {
        Object.entries(target).forEach(([key, value]) => {
          if (value === null) {
            params.delete(key);
          } else {
            params.set(key, value);
          }
        });
        return params;
      },
      { replace: true },
    );
  }, [pageNumber, debouncedSearch, sortField, sortDirection, defaults, setSearchParams]);

  // Déclaré après l'écriture : l'URL ne diffère du dernier état synchronisé que si elle a changé de l'extérieur.
  useEffect(() => {
    const urlState = readTableState(searchParams, defaults);
    const urlParams = toTableUrlParams(urlState, defaults);
    if (syncedUrlParamsRef.current === null || areSameTableUrlParams(syncedUrlParamsRef.current, urlParams)) {
      return;
    }
    syncedUrlParamsRef.current = urlParams;
    prevSearchRef.current = urlState.search;
    setPageNumber(urlState.page);
    setSearch(urlState.search);
    flushSearch(urlState.search);
    setSortField(urlState.sortField);
    setSortDirection(urlState.sortDirection);
  }, [searchParams, defaults, flushSearch]);

  const queryParams = useMemo(
    () =>
      ({
        pageNumber,
        pageSize,
        text: debouncedSearch.trim() || undefined,
        ...additionalQueryParams,
      }) as TQueryParams,
    [pageNumber, pageSize, debouncedSearch, additionalQueryParams],
  );

  const sortOptions = useMemo((): SortOption[] => {
    if (!sortField) return [];
    return [{ key: sortField, order: sortDirection }];
  }, [sortField, sortDirection]);

  const handleSort = useCallback(
    // `null` = tri effacé par la grille : on conserve le tri courant (comportement historique),
    // ce qui permet de brancher `onSortChange: handleSort` sans adaptateur dans les pages.
    (field: string | null) => {
      if (!field) {
        return;
      }
      if (sortField === field) {
        setSortDirection(sortDirection === "asc" ? "desc" : "asc");
      } else {
        setSortField(field);
        setSortDirection("asc");
      }
    },
    [sortField, sortDirection],
  );

  const resetFilters = useCallback(() => {
    setSearch("");
    // Le reset est une action explicite : sans flush, la requête repartirait avec l'ancien texte
    // pendant la durée du debounce, puis une seconde fois une fois celui-ci écoulé.
    flushSearch("");
    setPageNumber(pageDefault);
    setSortField(defaultSortField);
    setSortDirection(defaultSortDirection);

    // Clear URL params — pagination/tri/recherche et filtres métier de la table, en un seul écrit.
    // Un écrit unique évite que plusieurs setSearchParams synchrones (issus d'instances distinctes) ne
    // s'écrasent : chacun se ferme sur le même snapshot d'URL, seul le dernier passerait.
    setSearchParams(
      params => {
        params.delete("page");
        params.delete("search");
        params.delete("sortField");
        params.delete("sortDirection");
        resetUrlParams.forEach(key => {
          params.delete(key);
        });
        return params;
      },
      { replace: true },
    );

    onResetFilters();
  }, [defaultSortField, defaultSortDirection, flushSearch, setSearchParams, resetUrlParams, onResetFilters]);

  const queryKey = useMemo(() => {
    return [...baseQueryKey, queryParams, sortOptions];
  }, [baseQueryKey, queryParams, sortOptions]);

  const {
    data: paginationResult,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () => queryFn(queryParams, sortOptions),
    enabled,
  });

  return {
    paginationResult,
    isLoading,
    error,
    refetch,
    pageNumber,
    pageSize,
    setPageNumber,
    setPageSize,
    search,
    debouncedSearch,
    setSearch,
    sortField,
    sortDirection,
    handleSort,
    resetFilters,
  };
};
