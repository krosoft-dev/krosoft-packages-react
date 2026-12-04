import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { describe, it, expect } from "vitest";
import { useTable } from "../../../src/hooks/behavior/useTable";

const wrapper = (initialEntries: string[] = ["/"]): React.FC<{ children: React.ReactNode }> => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function TableWrapper({ children }: { children: React.ReactNode }): React.ReactElement {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
};

const useTableWithRouter = () => {
  const table = useTable({
    queryKey: ["items"],
    queryFn: () => Promise.resolve({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10, totalPages: 0 }),
    defaultSortField: "createdAt",
    defaultSortDirection: "desc",
  });
  return { table, navigate: useNavigate(), location: useLocation() };
};

const urlParam = (search: string, key: string): string | null => new URLSearchParams(search).get(key);

describe("useTable", () => {
  it("lit la recherche, la page et le tri présents dans l'URL au montage", () => {
    const { result } = renderHook(useTableWithRouter, { wrapper: wrapper(["/?search=abc&page=2&sortField=name&sortDirection=asc"]) });

    expect(result.current.table.search).toBe("abc");
    expect(result.current.table.pageNumber).toBe(2);
    expect(result.current.table.sortField).toBe("name");
    expect(result.current.table.sortDirection).toBe("asc");
  });

  it("applique une recherche arrivée par un lien vers la page courante sans la réécraser", async () => {
    const { result } = renderHook(useTableWithRouter, { wrapper: wrapper(["/?search=ancien"]) });

    act(() => {
      void result.current.navigate("/?search=nouveau");
    });

    await waitFor(() => {
      expect(result.current.table.debouncedSearch).toBe("nouveau");
    });
    expect(result.current.table.search).toBe("nouveau");
    expect(urlParam(result.current.location.search, "search")).toBe("nouveau");
  });

  it("conserve la page demandée par le lien même quand la recherche change", async () => {
    const { result } = renderHook(useTableWithRouter, { wrapper: wrapper(["/?search=ancien"]) });

    act(() => {
      void result.current.navigate("/?search=nouveau&page=3");
    });

    await waitFor(() => {
      expect(result.current.table.pageNumber).toBe(3);
    });
    expect(urlParam(result.current.location.search, "page")).toBe("3");
  });

  it("écrit toujours dans l'URL la recherche saisie, une fois le debounce écoulé", async () => {
    const { result } = renderHook(useTableWithRouter, { wrapper: wrapper() });

    act(() => {
      result.current.table.setSearch("saisie");
    });

    await waitFor(() => {
      expect(urlParam(result.current.location.search, "search")).toBe("saisie");
    });
  });

  it("vide l'URL à la réinitialisation", async () => {
    const { result } = renderHook(useTableWithRouter, { wrapper: wrapper(["/?search=abc&page=2"]) });

    act(() => {
      result.current.table.resetFilters();
    });

    await waitFor(() => {
      expect(result.current.location.search).toBe("");
    });
    expect(result.current.table.search).toBe("");
    expect(result.current.table.pageNumber).toBe(1);
  });
});
