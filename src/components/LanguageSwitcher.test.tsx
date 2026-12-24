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
    expect(dialog.getByRole("button", { pressed: true })).toHaveTextContent(
      "АвтоматичноКакто е в браузъра: български"
    );
    expect(dialog.getByRole("button", { pressed: true })).toHaveFocus();
  });

  it("falls back to English and says why", () => {
    renderSwitcher("de-DE");

    expect(document.documentElement.lang).toBe("en");
    expect(openDialog().getByRole("button", { pressed: true })).toHaveTextContent(
      "English, because your browser's language isn't supported"
    );
  });

  it("switches at once, remembers the choice and can go back to automatic", () => {
    renderSwitcher("en-US");

    fireEvent.click(openDialog().getByRole("button", { name: "Български" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.documentElement.lang).toBe("bg");
    expect(localStorage.getItem("language")).toBe("bg");

    fireEvent.click(openDialog().getByRole("button", { name: /^Автоматично/ }));
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("language")).toBeNull();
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

  it("follows a change of the browser's language only while automatic", () => {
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
