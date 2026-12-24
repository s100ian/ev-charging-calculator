import { messages, type Language } from "../i18n/language";
import { toPlainMessages } from "./plain-messages";

/** Every unit test runs once per language; vite.config.ts sets which one. */
export const language: Language = import.meta.env.TEST_LANGUAGE;

/** The texts in the language under test. */
export const t = toPlainMessages(messages[language]);

export const dayPriceLabel = `${t.day} ${t.pricePerKwh}`;
export const nightPriceLabel = `${t.night} ${t.pricePerKwh}`;
