import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MultiSelectFilters } from "../../../../src/components/core/filters/MultiSelectFilters";

const statuts = [
  { value: "actif", label: "Actif" },
  { value: "inactif", label: "Inactif" },
];

const villes = [
  { value: "paris", label: "Paris" },
  { value: "lyon", label: "Lyon" },
];

const onStatutsChange = vi.fn();
const onVillesChange = vi.fn();

const renderFilters = (selectedStatuts: string[] = [], selectedVilles: string[] = []): HTMLButtonElement[] => {
  const { container } = render(
    <MultiSelectFilters
      filters={[
        { key: "statuts", placeholderKey: "Statuts", options: statuts, selected: selectedStatuts, onChange: onStatutsChange },
        { key: "villes", placeholderKey: "Villes", options: villes, selected: selectedVilles, onChange: onVillesChange },
      ]}
    />,
  );

  return [...container.querySelectorAll<HTMLButtonElement>("button[aria-haspopup='dialog']")];
};

const itemOf = (label: string): Element => screen.getByText(label, { selector: "[cmdk-item] span" });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("MultiSelectFilters", () => {
  it("affiche les filtres dans l'ordre de leur déclaration", () => {
    const triggers = renderFilters();

    expect(triggers.map(trigger => trigger.textContent)).toEqual(["Statuts", "Villes"]);
  });

  it("traduit le placeholder avec les clés de l'application", async () => {
    const i18n = createInstance();
    await i18n.init({ lng: "fr", resources: { fr: { translation: { clients: { statut: "Statut du client" } } } } });

    render(
      <I18nextProvider i18n={i18n}>
        <MultiSelectFilters filters={[{ key: "statuts", placeholderKey: "clients.statut", options: statuts, selected: [], onChange: onStatutsChange }]} />
      </I18nextProvider>,
    );

    expect(screen.getByText("Statut du client")).toBeTruthy();
  });

  it("ajoute une valeur sur le seul filtre concerné", () => {
    const [, villesTrigger] = renderFilters(["actif"], ["paris"]);

    fireEvent.click(villesTrigger);
    fireEvent.click(itemOf("Lyon"));

    expect(onVillesChange).toHaveBeenCalledExactlyOnceWith(["paris", "lyon"]);
    expect(onStatutsChange).not.toHaveBeenCalled();
  });

  it("retire une valeur déjà sélectionnée", () => {
    const [statutsTrigger] = renderFilters(["actif", "inactif"]);

    fireEvent.click(statutsTrigger);
    fireEvent.click(itemOf("Actif"));

    expect(onStatutsChange).toHaveBeenCalledExactlyOnceWith(["inactif"]);
    expect(onVillesChange).not.toHaveBeenCalled();
  });

  it("« Tout sélectionner » transmet toutes les valeurs du filtre", () => {
    const [statutsTrigger] = renderFilters();

    fireEvent.click(statutsTrigger);
    fireEvent.click(screen.getByText("Tout sélectionner"));

    expect(onStatutsChange).toHaveBeenCalledExactlyOnceWith(["actif", "inactif"]);
    expect(onVillesChange).not.toHaveBeenCalled();
  });

  it("la croix du trigger vide le filtre", () => {
    renderFilters(["actif"], ["paris"]);

    fireEvent.click(screen.getAllByLabelText("Effacer la sélection")[0]);

    expect(onStatutsChange).toHaveBeenCalledExactlyOnceWith([]);
    expect(onVillesChange).not.toHaveBeenCalled();
  });
});
