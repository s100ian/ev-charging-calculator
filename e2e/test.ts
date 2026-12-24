import { test as base } from "@playwright/test";
import type { Messages } from "../src/i18n/en";
import { findSupportedLanguage, messages } from "../src/i18n/language";
import { toPlainMessages } from "../src/test/plain-messages";

/** Adds the texts in the language of the browser. Every test runs once per language. */
export const test = base.extend<{ t: Messages }>({
  t: async ({ locale }, provide) => {
    await provide(toPlainMessages(messages[findSupportedLanguage([locale ?? "en"]) ?? "en"]));
  },
});

export { expect, type Page } from "@playwright/test";
