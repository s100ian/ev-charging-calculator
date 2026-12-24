import { render, screen, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { ThemeProvider, useTheme } from "./ThemeContext";

type ChangeListener = (e: { matches: boolean }) => void;

let changeListeners: ChangeListener[] = [];
let systemPrefersDark = false;

const mockMatchMedia = (prefersDark: boolean) => {
  changeListeners = [];
  systemPrefersDark = prefersDark;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: systemPrefersDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_: string, listener: ChangeListener) => {
        changeListeners.push(listener);
      }),
      removeEventListener: vi.fn((_: string, listener: ChangeListener) => {
        changeListeners = changeListeners.filter((l) => l !== listener);
      }),
      dispatchEvent: vi.fn(),
    })),
  });
};

const emitSystemThemeChange = (prefersDark: boolean) => {
  act(() => {
    systemPrefersDark = prefersDark;
    changeListeners.forEach((listener) => listener({ matches: prefersDark }));
  });
};

const ThemeConsumer = () => {
  const { theme } = useTheme();
  return <span data-testid="theme-value">{theme}</span>;
};

const renderWithProvider = () =>
  render(
    <ThemeProvider>
      <ThemeConsumer />
    </ThemeProvider>
  );

describe("ThemeContext", () => {
  beforeEach(() => {
    localStorage.clear();
    mockMatchMedia(false);
  });

  it("throws when useTheme is used outside ThemeProvider", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ThemeConsumer />)).toThrow(
      "useTheme must be used within a ThemeProvider"
    );
    consoleSpy.mockRestore();
  });

  it("uses the light theme when the device prefers light", () => {
    mockMatchMedia(false);
    renderWithProvider();
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("uses the dark theme when the device prefers dark", () => {
    mockMatchMedia(true);
    renderWithProvider();
    expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("ignores a theme saved by the former manual toggle", () => {
    mockMatchMedia(false);
    localStorage.setItem("theme", "dark");
    renderWithProvider();
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("follows the device when its theme changes while the app is open", () => {
    mockMatchMedia(false);
    renderWithProvider();

    emitSystemThemeChange(true);
    expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    emitSystemThemeChange(false);
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("picks up a device theme change made before it started listening", () => {
    let prefersDark = false;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => {
        const result = {
          matches: prefersDark,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        };
        // The device switches to dark right after the initial render reads it
        prefersDark = true;
        return result;
      }),
    });

    renderWithProvider();
    expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
  });

  it("stops listening for device theme changes on unmount", () => {
    const { unmount } = renderWithProvider();
    expect(changeListeners).toHaveLength(1);
    unmount();
    expect(changeListeners).toHaveLength(0);
  });

  it("matches the browser's theme color to the theme", () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);

    try {
      renderWithProvider();
      expect(meta.content).toBe("#f9fafb");

      emitSystemThemeChange(true);
      expect(meta.content).toBe("#18181b");
    } finally {
      meta.remove();
    }
  });
});
