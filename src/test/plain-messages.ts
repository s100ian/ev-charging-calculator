import type { Messages } from "../i18n/en";

const withPlainSpaces = (value: unknown): unknown => {
  if (typeof value === "function") {
    return (...args: unknown[]) => withPlainSpaces(value(...args));
  }

  return typeof value === "string" ? value.replace(/\u00a0/g, " ") : value;
};

/** Turns non-breaking spaces into plain ones, which is how the test tools read the page. */
export const toPlainMessages = (messages: Messages) =>
  Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [key, withPlainSpaces(value)])
  ) as Messages;
