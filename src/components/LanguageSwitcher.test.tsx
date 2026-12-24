import { act, fireEvent, render, screen } from "@testing-library/react";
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

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "languages", "get").mockImplementation(() => browserLanguages);
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("starts in the browser's language and offers the other one", () => {
    renderSwitcher("bg-BG", "en");

    expect(document.documentElement.lang).toBe("bg");
    expect(document.title).toBe("Калкулатор за зареждане");
    const button = screen.getByRole("button", { name: "EN. Switch to English" });
    expect(button).toHaveTextContent("EN");
    expect(button).toHaveAttribute("lang", "en");
    expect(localStorage.getItem("language")).toBeNull();
  });

  it("falls back to English", () => {
    renderSwitcher("de-DE");

    expect(document.documentElement.lang).toBe("en");
    expect(screen.getByRole("button")).toHaveTextContent("БГ");
  });

  it("switches there and back at once, and remembers the choice", () => {
    renderSwitcher("en-US");

    fireEvent.click(screen.getByRole("button", { name: "БГ. Превключи на български" }));
    expect(document.documentElement.lang).toBe("bg");
    expect(localStorage.getItem("language")).toBe("bg");

    fireEvent.click(screen.getByRole("button", { name: "EN. Switch to English" }));
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("language")).toBe("en");
  });

  it("works in English without a provider", () => {
    render(<LanguageSwitcher />);

    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("БГ");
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

    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button"));
    changeBrowserLanguage("en");
    expect(document.documentElement.lang).toBe("bg");
  });
});
