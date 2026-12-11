import type { TabConfig } from "@/types/TabConfig";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileText, Settings, Users } from "lucide-react";
import { AppTabs } from "@/components/core/tabs/AppTabs";
import { TABLE_URL_PARAMS } from "@/hooks/behavior/useTable";
import { useSearchParams } from "react-router-dom";

const makeContent = (label: string) => (_id: string | null | undefined) => (
  <div className="p-4 rounded-lg border bg-muted/30 text-sm text-muted-foreground">
    Contenu de l'onglet <strong>{label}</strong>
  </div>
);

const makeContentWithId = (label: string) => (id: string | null | undefined) => (
  <div className="p-4 rounded-lg border bg-muted/30 text-sm text-muted-foreground">
    Contenu de l'onglet <strong>{label}</strong> — ID : <code>{id ?? "—"}</code>
  </div>
);

const basicTabs: TabConfig[] = [
  { value: "informations", titleKey: "Informations", component: makeContent("Informations") },
  { value: "contacts", titleKey: "Contacts", component: makeContent("Contacts") },
  { value: "documents", titleKey: "Documents", component: makeContent("Documents") },
];

const tabsWithIcons: TabConfig[] = [
  { value: "informations", titleKey: "Informations", icon: FileText, component: makeContent("Informations") },
  { value: "equipe", titleKey: "Équipe", icon: Users, component: makeContent("Équipe") },
  { value: "parametres", titleKey: "Paramètres", icon: Settings, component: makeContent("Paramètres") },
];

const manyTabs: TabConfig[] = ["Informations générales", "Visualisation", "Exécutions", "Planifications", "Historique", "Paramètres"].map(label => ({
  value: label.toLowerCase().replace(/\s/g, "-"),
  titleKey: label,
  component: makeContent(label),
}));

type SampleItem = { contacts: number; documents: number };

const tabsWithCount: TabConfig<SampleItem>[] = [
  {
    value: "contacts",
    titleKey: "Contacts",
    icon: Users,
    component: makeContent("Contacts"),
    count: item => item?.contacts ?? 0,
  },
  {
    value: "documents",
    titleKey: "Documents",
    icon: FileText,
    component: makeContent("Documents"),
    count: item => item?.documents ?? 0,
  },
  {
    value: "parametres",
    titleKey: "Paramètres",
    icon: Settings,
    component: makeContent("Paramètres"),
  },
];

const meta: Meta<typeof AppTabs> = {
  title: "Core/Tabs/AppTabs",
  component: AppTabs,
  args: {
    tabs: basicTabs,
  },
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj<typeof AppTabs>;

export const Default: Story = {};

export const WithIcons: Story = {
  args: {
    tabs: tabsWithIcons,
  },
};

export const WithCount: Story = {
  args: {
    tabs: tabsWithCount,
    item: { contacts: 12, documents: 4 },
  },
};

export const WithCountNoItem: Story = {
  args: {
    tabs: tabsWithCount,
  },
};

export const WithItemId: Story = {
  args: {
    tabs: [
      { value: "informations", titleKey: "Informations", component: makeContentWithId("Informations") },
      { value: "contacts", titleKey: "Contacts", component: makeContentWithId("Contacts") },
      { value: "documents", titleKey: "Documents", component: makeContentWithId("Documents") },
    ],
    itemId: "abc-123",
  },
};

export const WithDisabledTab: Story = {
  args: {
    tabs: [...basicTabs.slice(0, 2), { ...basicTabs[2], disabled: true }],
  },
};

export const FitWidth: Story = {
  args: {
    tabs: tabsWithIcons,
    fit: true,
  },
};

// AppTabs imbriqués : le niveau parent pilote ?tab=, l'enfant ?subtab=. Les deux noms de
// paramètres étant distincts, changer un sous-onglet ne touche pas l'onglet parent (et vice versa).
const nestedChildTabs: TabConfig[] = [
  { value: "apercu", titleKey: "Aperçu", component: makeContent("Aperçu") },
  { value: "detail", titleKey: "Détail", component: makeContent("Détail") },
];

const nestedParentTabs: TabConfig[] = [
  { value: "informations", titleKey: "Informations", component: makeContent("Informations") },
  {
    value: "metriques",
    titleKey: "Métriques",
    component: () => <AppTabs tabs={nestedChildTabs} paramName="subtab" fit />,
  },
];

export const Nested: Story = {
  args: {
    tabs: nestedParentTabs,
  },
};

// Largeur volontairement contrainte pour reproduire le mobile : la liste défile
// horizontalement au lieu d'élargir la page.
export const ScrollableTabs: Story = {
  args: {
    tabs: manyTabs,
  },
  render: args => (
    <div className="max-w-[360px] border border-dashed border-border p-2">
      <AppTabs {...args} />
    </div>
  ),
};

// Chaque onglet porte sa propre table : les paramètres de useTable (page, recherche, tri) d'un onglet
// n'ont pas de sens pour l'autre et sont effacés au changement d'onglet. "keep" est conservé.
export const ResetParamsOnChange: Story = {
  args: {
    tabs: basicTabs,
    resetParamsOnChange: TABLE_URL_PARAMS,
  },
  render: function Render(args) {
    const [searchParams, setSearchParams] = useSearchParams();
    const simulateTableState = (): void => {
      setSearchParams(params => {
        params.set("page", "3");
        params.set("sortField", "createdAt");
        params.set("sortDirection", "desc");
        params.set("keep", "1");
        return params;
      });
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <button type="button" className="rounded border px-2 py-1" onClick={simulateTableState}>
            Simuler page 3 + tri
          </button>
          <code>?{searchParams.toString()}</code>
        </div>
        <AppTabs {...args} />
      </div>
    );
  },
};
