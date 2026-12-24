import { bg } from "./bg";
import { en, type Messages } from "./en";

export type Language = "bg" | "en";

export const messages: Record<Language, Messages> = { bg, en };

/** Each language in its own words, for those who read only that one. */
export const languages: { code: Language; shortName: string; switchLabel: string }[] = [
  { code: "bg", shortName: "БГ", switchLabel: "БГ. Превключи на български" },
  { code: "en", shortName: "EN", switchLabel: "EN. Switch to English" },
];

const STORAGE_KEY = "language";

const isLanguage = (value: unknown): value is Language =>
  languages.some(({ code }) => code === value);

/** The first of the browser's languages that the app has; null when it has none. */
export const findSupportedLanguage = (browserLanguages: readonly string[]): Language | null =>
  browserLanguages
    .map((browserLanguage) => browserLanguage.toLowerCase().split("-")[0])
    .find(isLanguage) ?? null;

/** Null until the user picks a language. */
export const getStoredLanguage = (): Language | null => {
  try {
    const storedValue = localStorage.getItem(STORAGE_KEY);

    return isLanguage(storedValue) ? storedValue : null;
  } catch {
    return null;
  }
};

export const storeLanguage = (language: Language): void => {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // localStorage unavailable (incognito, quota exceeded, disabled)
  }
};
