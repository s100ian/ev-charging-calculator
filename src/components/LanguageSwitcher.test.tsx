import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "../context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";

let browserLanguages: string[];

const renderSwitcher = (...languages: string[]) => {
  browserLanguages = languages;
  render(
    <LanguageProvider>
      <LanguageSwitcher />
    </LanguageProvider>
  );
};

const openDialog = () => {
  fireEvent.click(screen.getByRole("button", { name: /^(БГ|EN)\./ }));
  return within(screen.getByRole("dialog"));
};

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "languages", "get").mockImplementation(() => browserLanguages);
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("starts in the browser's language", () => {
    renderSwitcher("bg-BG", "en");

    expect(screen.getByRole("button")).toHaveTextContent("БГ");
    expect(document.documentElement.lang).toBe("bg");
    expect(document.title).toBe("Калкулатор за зареждане");
    const dialog = openDialog();
    expect(dialog.getByRole("button", { pressed: true })).toHaveTextContent("Български");
    expect(dialog.getByRole("button", { pressed: true })).toHaveFocus();
  });

  it("falls back to English", () => {
    renderSwitcher("de-DE");

    expect(document.documentElement.lang).toBe("en");
    expect(openDialog().getByRole("button", { pressed: true })).toHaveTextContent("English");
  });

  it("offers only the languages, switches at once and remembers the choice", () => {
    renderSwitcher("en-US");
    const dialog = openDialog();

    expect(dialog.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Български",
      "English",
      "Close",
    ]);
    fireEvent.click(dialog.getByRole("button", { name: "Български" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.documentElement.lang).toBe("bg");
    expect(localStorage.getItem("language")).toBe("bg");
  });

  it("opens once in strict mode, and works in English without a provider", () => {
    render(
      <StrictMode>
        <LanguageSwitcher />
      </StrictMode>
    );

    fireEvent.click(openDialog().getByRole("button", { name: "Български" }));
    expect(screen.getByRole("button")).toHaveTextContent("EN");
  });

  it("closes without a change", () => {
    renderSwitcher("en-US");

    fireEvent.click(openDialog().getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    openDialog();
    fireEvent.click(screen.getByRole("heading", { name: "Language" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem("language")).toBeNull();
  });

  it("follows a change of the browser's language only until the user picks one", () => {
    renderSwitcher("en-US");
    const changeBrowserLanguage = (language: string) =>
      act(() => {
        browserLanguages = [language];
        window.dispatchEvent(new Event("languagechange"));
      });

    changeBrowserLanguage("bg");
    expect(document.documentElement.lang).toBe("bg");

    fireEvent.click(openDialog().getByRole("button", { name: "Български" }));
    changeBrowserLanguage("en");
    expect(document.documentElement.lang).toBe("bg");
  });
});
