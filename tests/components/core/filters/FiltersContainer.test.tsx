import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FiltersContainer } from "../../../../src/components/core/filters/FiltersContainer";

const stubContainerWidth = (width: number): void => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("w-full") ? width : 0;
  });
};

const renderContainer = (compactBelow?: number): void => {
  render(
    <FiltersContainer search="" onSearch={() => undefined} onReset={() => undefined} compactBelow={compactBelow}>
      <input placeholder="Statuts" />
    </FiltersContainer>,
  );
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("FiltersContainer", () => {
  it("affiche les filtres en ligne quand le conteneur est large", () => {
    stubContainerWidth(1200);

    renderContainer();

    expect(screen.getByPlaceholderText("Statuts")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("replie les filtres dans un panneau latéral quand le conteneur est étroit", () => {
    stubContainerWidth(600);

    renderContainer();

    expect(screen.queryByPlaceholderText("Statuts")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Filtrer" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(document.querySelector("[data-vaul-drawer]")).toBeNull();
    expect(screen.getByPlaceholderText("Statuts")).toBeTruthy();
  });

  it("replie les filtres dans le tiroir du bas sur mobile", () => {
    vi.stubGlobal("innerWidth", 375);
    stubContainerWidth(1200);

    renderContainer();

    expect(screen.queryByPlaceholderText("Statuts")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Filtrer" }));

    expect(document.querySelector("[data-vaul-drawer]")).not.toBeNull();
    expect(screen.getByPlaceholderText("Statuts")).toBeTruthy();
  });

  it("respecte un seuil compactBelow personnalisé", () => {
    stubContainerWidth(1000);

    renderContainer(1100);

    expect(screen.queryByPlaceholderText("Statuts")).toBeNull();
  });
});
