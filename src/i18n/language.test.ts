import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findSupportedLanguage,
  getStoredLanguageChoice,
  messages,
  storeLanguageChoice,
} from "./language";

describe("language", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it.each([
    [["bg-BG", "en"], "bg"],
    [["BG"], "bg"],
    [["en-US", "bg"], "en"],
    [["de-DE", "bg", "en"], "bg"],
    [["ru", "mk"], null],
    [[], null],
  ])("finds the first supported language of %j", (browserLanguages, expected) => {
    expect(findSupportedLanguage(browserLanguages)).toBe(expected);
  });

  it("follows the browser until a language is stored, and again when it is dropped", () => {
    expect(getStoredLanguageChoice()).toBe("auto");
    storeLanguageChoice("bg");
    expect(getStoredLanguageChoice()).toBe("bg");
    storeLanguageChoice("auto");
    expect(localStorage.getItem("language")).toBeNull();
  });

  it("ignores an unknown stored language", () => {
    localStorage.setItem("language", "de");
    expect(getStoredLanguageChoice()).toBe("auto");
  });

  it("follows the browser when localStorage is unavailable", () => {
    const fail = () => {
      throw new Error("storage unavailable");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(fail);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(fail);

    expect(() => storeLanguageChoice("bg")).not.toThrow();
    expect(getStoredLanguageChoice()).toBe("auto");
  });

  it("formats prices the way each language writes them", () => {
    expect(messages.en.money("0.25", "€")).toBe("€0.25");
    expect(messages.bg.money("0.25", "€")).toBe("0,25\u00a0€");
  });
});
