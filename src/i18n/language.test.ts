import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findSupportedLanguage,
  getStoredLanguage,
  messages,
  storeLanguage,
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

  it("has no stored language until one is picked", () => {
    expect(getStoredLanguage()).toBeNull();
    storeLanguage("bg");
    expect(getStoredLanguage()).toBe("bg");
  });

  it("ignores an unknown stored language", () => {
    localStorage.setItem("language", "de");
    expect(getStoredLanguage()).toBeNull();
  });

  it("has no stored language when localStorage is unavailable", () => {
    const fail = () => {
      throw new Error("storage unavailable");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(fail);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(fail);

    expect(() => storeLanguage("bg")).not.toThrow();
    expect(getStoredLanguage()).toBeNull();
  });

  it("formats prices the way each language writes them", () => {
    expect(messages.en.money("0.25", "€")).toBe("€0.25");
    expect(messages.bg.money("0.25", "€")).toBe("0,25\u00a0€");
  });
});
