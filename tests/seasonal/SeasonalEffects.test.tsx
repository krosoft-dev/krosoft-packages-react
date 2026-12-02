import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeasonalEffects } from "../../src/seasonal/SeasonalEffects";
import { SeasonalEffectsSettings } from "../../src/seasonal/SeasonalEffectsSettings";
import { useSnowEffect } from "../../src/seasonal/useSeasonalEffects";

// react-snowfall dessine sur un canvas, que jsdom ne sait pas rendre.
vi.mock("react-snowfall", () => ({
  default: ({ style }: { style?: React.CSSProperties }) => <div data-testid="snow" style={style} />,
}));

// Les emojis sont rendus en texte pour savoir quel effet est affiché.
const { fakeEmojiSnowfall } = vi.hoisted(() => ({
  fakeEmojiSnowfall: ({ emojis }: { emojis: readonly string[] }) => <div data-testid="emojis">{emojis.join("")}</div>,
}));
vi.mock("../../src/seasonal/EmojiSnowfall", () => ({ EmojiSnowfall: fakeEmojiSnowfall }));

// Sans i18next initialisé, `useKrosoftTranslation` retombe sur le français embarqué.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, ready: false, i18n: { exists: () => false } }),
}));

const PREFIX = "test_";

const setToday = (date: string): void => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${date}T12:00:00`));
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("SeasonalEffects", () => {
  it("affiche la neige en décembre", () => {
    setToday("2026-12-15");
    render(<SeasonalEffects storagePrefix={PREFIX} />);

    expect(screen.queryByTestId("snow")).not.toBeNull();
    expect(screen.queryByTestId("emojis")).toBeNull();
  });

  it("affiche Halloween pendant sa période", () => {
    setToday("2026-10-31");
    render(<SeasonalEffects storagePrefix={PREFIX} />);

    expect(screen.getByTestId("emojis").textContent).toContain("🎃");
    expect(screen.queryByTestId("snow")).toBeNull();
  });

  it("n'affiche rien hors saison", () => {
    setToday("2026-06-15");
    const { container } = render(<SeasonalEffects storagePrefix={PREFIX} />);

    expect(container.innerHTML).toBe("");
  });

  it("respecte la désactivation mémorisée", () => {
    setToday("2026-12-15");
    localStorage.setItem(`${PREFIX}snow-effect-enabled`, "false");
    render(<SeasonalEffects storagePrefix={PREFIX} />);

    expect(screen.queryByTestId("snow")).toBeNull();
  });
});

describe("SeasonalEffects avec neige accumulée", () => {
  const animation = Object.assign(new EventTarget(), { cancel: vi.fn() });
  const animate = vi.fn(() => animation as unknown as Animation);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00"));
    animate.mockClear();
    Element.prototype.animate = animate;
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  it("n'accumule rien par défaut", () => {
    render(<SeasonalEffects storagePrefix={PREFIX} />);

    expect(screen.queryByTestId("snow-pile")).toBeNull();
  });

  it.each([20, 44])("accumule jusqu'à %i px", height => {
    render(<SeasonalEffects storagePrefix={PREFIX} snowPileHeight={height} />);

    expect(screen.getByTestId("snow-pile").style.height).toBe(`${String(height)}px`);
  });

  it("arrête les flocons après la durée, puis retire tout une fois la neige fondue", () => {
    const { container } = render(<SeasonalEffects storagePrefix={PREFIX} snowPileHeight={20} snowDuration={10} />);
    expect(screen.getByTestId("snow").style.opacity).toBe("1");

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByTestId("snow").style.opacity).toBe("0");
    expect(animate).toHaveBeenCalledTimes(1);

    act(() => {
      animation.dispatchEvent(new Event("finish"));
    });
    expect(container.innerHTML).toBe("");
  });

  it("n'affiche rien si l'utilisateur réduit les animations", () => {
    const matchMedia = vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    const { container } = render(<SeasonalEffects storagePrefix={PREFIX} snowPileHeight={20} />);

    expect(container.innerHTML).toBe("");
    matchMedia.mockRestore();
  });
});

describe("useSnowEffect", () => {
  it("est activé par défaut et partage la préférence entre composants", () => {
    const first = renderHook(() => useSnowEffect(PREFIX));
    const second = renderHook(() => useSnowEffect(PREFIX));
    expect(first.result.current.isSnowEnabled).toBe(true);

    act(() => {
      first.result.current.setSnowEnabled(false);
    });

    expect(localStorage.getItem(`${PREFIX}snow-effect-enabled`)).toBe("false");
    expect(second.result.current.isSnowEnabled).toBe(false);
  });
});

describe("SeasonalEffectsSettings", () => {
  it("masque l'interrupteur Halloween hors période", () => {
    setToday("2026-06-15");
    render(<SeasonalEffectsSettings storagePrefix={PREFIX} />);

    expect(screen.queryByLabelText("Effet neige")).not.toBeNull();
    expect(screen.queryByLabelText("Effet Halloween")).toBeNull();
  });

  it("enregistre le choix de l'utilisateur", () => {
    setToday("2026-10-31");
    render(<SeasonalEffectsSettings storagePrefix={PREFIX} />);

    fireEvent.click(screen.getByLabelText("Effet Halloween"));

    expect(localStorage.getItem(`${PREFIX}halloween-effect-enabled`)).toBe("false");
    expect(screen.getByLabelText("Effet Halloween").getAttribute("aria-checked")).toBe("false");
  });
});
