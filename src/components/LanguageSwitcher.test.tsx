import { act, fireEvent, render, screen, within } from "@testing-library/react";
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

const openMenu = () => {
  fireEvent.click(screen.getByRole("button", { name: /^(БГ|EN)\./ }));
  return within(screen.getByRole("group"));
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
    const menu = openMenu();
    expect(menu.getByRole("button", { pressed: true })).toHaveTextContent("Български");
    expect(menu.getByRole("button", { pressed: true })).toHaveFocus();
  });

  it("falls back to English", () => {
    renderSwitcher("de-DE");

    expect(document.documentElement.lang).toBe("en");
    expect(openMenu().getByRole("button", { pressed: true })).toHaveTextContent("English");
  });

  it("offers only the languages, switches at once and remembers the choice", () => {
    renderSwitcher("en-US");
    const menu = openMenu();

    expect(menu.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Български",
      "English",
    ]);
    fireEvent.click(menu.getByRole("button", { name: "Български" }));
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveFocus();
    expect(document.documentElement.lang).toBe("bg");
    expect(localStorage.getItem("language")).toBe("bg");
  });

  it("works in English without a provider", () => {
    render(<LanguageSwitcher />);

    fireEvent.click(openMenu().getByRole("button", { name: "Български" }));
    expect(screen.getByRole("button")).toHaveTextContent("EN");
  });

  it.each<[string, () => void]>([
    ["Escape", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
    ["a tap outside", () => fireEvent.click(screen.getByTestId("language-backdrop"))],
    ["the button", () => fireEvent.click(screen.getByRole("button", { expanded: true }))],
  ])("closes without a change with %s", (_, close) => {
    renderSwitcher("en-US");
    openMenu();

    fireEvent.keyDown(document.activeElement!, { key: "a" });
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    close();

    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { expanded: false })).toBeInTheDocument();
    expect(localStorage.getItem("language")).toBeNull();
  });

  it("closes when the focus moves on to the page, but not within the menu", () => {
    renderSwitcher("en-US");
    const menu = openMenu();
    const selected = menu.getByRole("button", { pressed: true });

    fireEvent.blur(selected, { relatedTarget: menu.getByRole("button", { pressed: false }) });
    fireEvent.blur(selected);
    expect(screen.getByRole("group")).toBeInTheDocument();

    fireEvent.blur(selected, { relatedTarget: document.body });
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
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

    fireEvent.click(openMenu().getByRole("button", { name: "Български" }));
    changeBrowserLanguage("en");
    expect(document.documentElement.lang).toBe("bg");
  });
});
