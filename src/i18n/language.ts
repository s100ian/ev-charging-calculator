import { bg } from "./bg";
import { en, type Messages } from "./en";

export type Language = "bg" | "en";

/** "auto" follows the browser. */
export type LanguageChoice = Language | "auto";

export const messages: Record<Language, Messages> = { bg, en };

/** Each language in its own words, so that everyone finds theirs. */
export const languages: { code: Language; shortName: string; name: string }[] = [
  { code: "bg", shortName: "БГ", name: "Български" },
  { code: "en", shortName: "EN", name: "English" },
];

const STORAGE_KEY = "language";

const isLanguage = (value: unknown): value is Language =>
  languages.some(({ code }) => code === value);

/** The first of the browser's languages that the app has; null when it has none. */
export const findSupportedLanguage = (browserLanguages: readonly string[]): Language | null =>
  browserLanguages
    .map((browserLanguage) => browserLanguage.toLowerCase().split("-")[0])
    .find(isLanguage) ?? null;

export const getStoredLanguageChoice = (): LanguageChoice => {
  try {
    const storedValue = localStorage.getItem(STORAGE_KEY);

    return isLanguage(storedValue) ? storedValue : "auto";
  } catch {
    return "auto";
  }
};

export const storeLanguageChoice = (choice: LanguageChoice): void => {
  try {
    if (choice === "auto") {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, choice);
    }
  } catch {
    // localStorage unavailable (incognito, quota exceeded, disabled)
  }
};
