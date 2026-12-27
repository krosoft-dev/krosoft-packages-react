import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { FiltersContainer } from "@/components/core/filters/FiltersContainer";
import { MultiSelectFilters } from "@/components/core/filters/MultiSelectFilters";
import type { MultiSelectFilter } from "@/types";

const STATUTS = [
  { value: "actif", label: "Actif", color: "#22c55e" },
  { value: "inactif", label: "Inactif", color: "#ef4444" },
  { value: "prospect", label: "Prospect", color: "#3b82f6" },
];

const VILLES = [
  { value: "paris", label: "Paris" },
  { value: "lyon", label: "Lyon" },
  { value: "marseille", label: "Marseille" },
  { value: "bordeaux", label: "Bordeaux" },
  { value: "nice", label: "Nice" },
  { value: "toulouse", label: "Toulouse" },
];

const meta: Meta<typeof MultiSelectFilters> = {
  title: "Core/Filters/MultiSelectFilters",
  component: MultiSelectFilters,
  parameters: {
    docs: {
      description: {
        component:
          "Filtres à choix multiple déclarés dans un tableau de configuration, à passer en `children` d'un `FiltersContainer`. " +
          'Chaque entrée rend un `MultiSelect` `variant="filter"`, dans l\'ordre de déclaration.',
      },
    },
  },
  decorators: [
    Story => (
      <div className="w-full p-4">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof MultiSelectFilters>;

export const Interactive: Story = {
  render: () => {
    const [search, setSearch] = useState("");
    const [statuts, setStatuts] = useState<string[]>([]);
    const [villes, setVilles] = useState<string[]>([]);

    const filters: MultiSelectFilter[] = [
      { key: "statuts", placeholderKey: "Statuts", options: STATUTS, selected: statuts, onChange: setStatuts },
      {
        key: "villes",
        placeholderKey: "Villes",
        options: VILLES,
        selected: villes,
        onChange: setVilles,
        searchable: true,
        searchPlaceholder: "Rechercher une ville...",
      },
    ];

    const reset = (): void => {
      setSearch("");
      setStatuts([]);
      setVilles([]);
    };

    return (
      <div className="space-y-6">
        <FiltersContainer
          search={search}
          searchPlaceholder="Rechercher un client..."
          activeFiltersCount={filters.filter(f => f.selected.length > 0).length}
          onSearch={setSearch}
          onReset={reset}
        >
          <MultiSelectFilters filters={filters} />
        </FiltersContainer>
        <div className="rounded border bg-muted p-3 text-xs">
          <p className="mb-1 font-medium">État courant :</p>
          <p className="mb-1">Recherche : {search.length > 0 ? `"${search}"` : "(vide)"}</p>
          <pre>{JSON.stringify({ statuts, villes }, null, 2)}</pre>
        </div>
      </div>
    );
  },
};
