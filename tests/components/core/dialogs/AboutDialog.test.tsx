import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AboutDialog, type AboutInfo } from "@/components/core/dialogs";

afterEach(() => {
  cleanup();
});

const renderDialog = (info: AboutInfo): void => {
  render(<AboutDialog open onOpenChange={vi.fn()} info={info} />);
};

describe("AboutDialog", () => {
  it("affiche la date et le commit sur 7 caractères, pas le statut", () => {
    renderDialog({ status: "Healthy", version: "1.4.2", date: "date-brute", environment: "production", sha: "4db145dba3c49c208696f366c3480a08c73a7451" });

    expect(screen.getByText("date-brute")).toBeTruthy();
    expect(screen.getByText("4db145d")).toBeTruthy();
    expect(screen.queryByText("Healthy")).toBeNull();
  });

  it("accepte encore buildDate", () => {
    renderDialog({ version: "1.4.2", buildDate: "ancienne-date" });

    expect(screen.getByText("ancienne-date")).toBeTruthy();
  });
});
