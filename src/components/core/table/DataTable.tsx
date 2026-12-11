import { useDataTable } from "@/hooks/ui/useDataTable";
import { useFixedColumns } from "@/hooks/ui/useFixedColumns";
import { useNarrowContainer } from "@/hooks/ui/useNarrowContainer";
import React, { useMemo, useRef } from "react";
import {
  COMPACT_ACTIONS_MAX_WIDTH,
  pageSizeDefault as DEFAULT_PAGE_SIZE,
  pagesSizes as DEFAULT_PAGE_SIZE_OPTIONS,
} from "../../../constants/datatable";
import { TableBody } from "./TableBody";
import { TableBulkActions } from "./TableBulkActions";
import { TableHeader } from "./TableHeader";
import { TablePagination } from "./TablePagination";
import { TableSettings } from "./TableSettings";
import type { DataTableConfig, DataTableServerState } from "../../../types";

export interface DataTableProps<T> {
  data: T[];
  isLoading?: boolean; // Indique si les données sont en cours de chargement
  error?: string | null; // Message d'erreur affiché si le chargement des données a échoué
  config: DataTableConfig<T>; // Colonnes, identification/navigation des lignes, actions, pagination et options regroupées
  server?: DataTableServerState; // État contrôlé server-side : sa présence active le mode server-side
}

export function DataTable<T>({ data, isLoading = false, error = null, config, server }: DataTableProps<T>): React.JSX.Element {
  const { columns, rowKey, rowSelectable, onRowClick, onRowNavigate, rowNavigable, actions, bulkActions } = config;
  const pageSizeDefault = config.pageSizeDefault ?? DEFAULT_PAGE_SIZE;
  const pageSizeOptions = config.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS;
  const dense = config.dense ?? false;
  const bordered = config.bordered ?? false;
  const draggableColumns = config.draggableColumns ?? false;
  const resizableColumns = config.resizableColumns ?? false;
  const columnVisibility = config.columnVisibility ?? false;
  const fixedActions = config.fixedActions ?? true;
  const scrollRef = useRef<HTMLDivElement>(null);
  const compactActions = useNarrowContainer(scrollRef, COMPACT_ACTIONS_MAX_WIDTH);

  const {
    sortColumn,
    sortDirection,
    selectedRows,
    setSelectedRows,
    visibleColumns,
    columnWidths,
    safeCurrentPage,
    totalPages,
    startIndex,
    endIndex,
    tableRef,
    hasActions,
    hasBulkActions,
    visibleColumnsArray,
    colSpanCount,
    paginatedData,
    handleSort,
    handleMouseDown,
    handleDragStart,
    handleDragOver,
    handleDrop,
    toggleColumnVisibility,
    setColumnsVisibility,
    toggleRowSelection,
    toggleSelectAll,
    pageSize,
    setPageSize,
    setCurrentPage,
  } = useDataTable({
    data,
    columns,
    rowKey,
    rowSelectable,
    pageSizeDefault,
    actions,
    bulkActions,
    columnVisibility,
    columnVisibilityState: config.columnVisibilityState,
    onColumnVisibilityChange: config.onColumnVisibilityChange,
    columnVisibilityStorage: config.columnVisibilityStorage,
    defaultSort: config.defaultSort,
    server,
  });

  // La case de sélection est toujours la première colonne : si une colonne est figée à gauche,
  // elle ne peut pas rester dans le flux, sinon la colonne figée viendrait la recouvrir.
  const fixedSelection = hasBulkActions && visibleColumnsArray.some(column => column.fixed === "left");
  const fixedColumns = useFixedColumns(tableRef);

  // Index par clé de la sélection (dérivé, pas un second état) : `selectedRows` porte des objets,
  // mais après un refetch une ligne sélectionnée n'a plus la même référence que dans `data` —
  // l'appartenance se teste donc par clé. Local au composant, comme le fait déjà `AppDataTable`.
  const selectedKeys = useMemo(() => new Set(selectedRows.map(rowKey)), [selectedRows, rowKey]);

  // État de la case « tout sélectionner », restreint à la page affichée et aux seules
  // lignes sélectionnables : la sélection peut couvrir d'autres pages, mais l'en-tête ne
  // parle que des lignes visibles, et une ligne non sélectionnable n'entre jamais en compte.
  const selectablePageRows = useMemo(() => (rowSelectable === undefined ? data : data.filter(rowSelectable)), [data, rowSelectable]);
  const allSelected = selectablePageRows.length > 0 && selectablePageRows.every(row => selectedKeys.has(rowKey(row)));
  const someSelected = !allSelected && selectablePageRows.some(row => selectedKeys.has(rowKey(row)));

  return (
    // Le tableau suit le preset de l'application — square reste square — mais
    // bascule sur les valeurs plafonnées : ni ses contrôles ni son cadre ne
    // prennent la forme capsule. Le scope couvre le cadre, les actions
    // groupées et la pagination. Les fallbacks correspondent au preset "soft".
    <div className="space-y-4 [--k-radius-control:var(--k-radius-control-dense,0.5rem)] [--k-radius-surface:var(--k-radius-surface-dense,0.75rem)]">
      {selectedRows.length > 0 && bulkActions !== undefined && bulkActions.length > 0 && (
        <TableBulkActions<T> selectedRows={selectedRows} setSelectedRows={setSelectedRows} bulkActions={bulkActions} />
      )}

      <div className="w-full bg-card rounded-surface border border-border overflow-hidden">
        <div ref={scrollRef} className="overflow-x-auto">
          <table ref={tableRef} className="w-full">
            <TableHeader
              hasBulkActions={hasBulkActions}
              allSelected={allSelected}
              someSelected={someSelected}
              toggleSelectAll={toggleSelectAll}
              visibleColumnsArray={visibleColumnsArray}
              draggableColumns={draggableColumns}
              resizableColumns={resizableColumns}
              columnWidths={columnWidths}
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              handleSort={handleSort}
              handleDragStart={handleDragStart}
              handleDragOver={handleDragOver}
              handleDrop={handleDrop}
              handleMouseDown={handleMouseDown}
              hasActions={hasActions}
              bordered={bordered}
              dense={dense}
              fixedColumns={fixedColumns}
              fixedSelection={fixedSelection}
              fixedActions={fixedActions}
              settingsNode={
                columnVisibility ? (
                  <TableSettings
                    columns={columns}
                    visibleColumns={visibleColumns}
                    toggleColumnVisibility={toggleColumnVisibility}
                    setColumnsVisibility={setColumnsVisibility}
                  />
                ) : undefined
              }
            />
            <TableBody
              bordered={bordered}
              dense={dense}
              isLoading={isLoading}
              error={error}
              colSpanCount={colSpanCount}
              messages={config.messages}
              paginatedData={paginatedData}
              rowKey={rowKey}
              onRowClick={onRowClick}
              onRowNavigate={onRowNavigate}
              rowNavigable={rowNavigable}
              hasBulkActions={hasBulkActions}
              rowSelectable={rowSelectable}
              selectedKeys={selectedKeys}
              toggleRowSelection={toggleRowSelection}
              visibleColumnsArray={visibleColumnsArray}
              columnWidths={columnWidths}
              hasActions={hasActions || columnVisibility}
              actions={actions}
              columns={columns}
              resizableColumns={resizableColumns}
              fixedColumns={fixedColumns}
              compactActions={compactActions}
            />
          </table>
        </div>

        <TablePagination
          totalItems={server?.totalRows ?? data.length}
          startIndex={startIndex}
          endIndex={endIndex}
          pageSize={pageSize}
          setPageSize={setPageSize}
          currentPage={safeCurrentPage}
          setCurrentPage={setCurrentPage}
          pageSizeOptions={pageSizeOptions}
          totalPages={totalPages}
        />
      </div>
    </div>
  );
}
