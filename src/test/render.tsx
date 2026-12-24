import * as testingLibrary from "@testing-library/react";
import { LanguageProvider } from "../context/LanguageContext";

/** Renders in the language under test. */
export const render = (ui: React.ReactElement) =>
  testingLibrary.render(ui, { wrapper: LanguageProvider });

/** Runs a hook in the language under test. */
export const renderHook = <Result,>(callback: () => Result) =>
  testingLibrary.renderHook(callback, { wrapper: LanguageProvider });
