import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { Messages } from "../i18n/en";
import {
  findSupportedLanguage,
  getStoredLanguageChoice,
  type Language,
  type LanguageChoice,
  messages,
  storeLanguageChoice,
} from "../i18n/language";

interface LanguageContextType {
  /** The language in use. */
  language: Language;
  t: Messages;
  choice: LanguageChoice;
  setChoice: (choice: LanguageChoice) => void;
  /** Null when the app has none of the browser's languages. */
  browserLanguage: Language | null;
}

// Components work without a provider, in English
const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  t: messages.en,
  choice: "auto",
  setChoice: () => {},
  browserLanguage: "en",
});

const getBrowserLanguage = () => findSupportedLanguage(navigator.languages);

const subscribeToBrowserLanguage = (onChange: () => void) => {
  window.addEventListener("languagechange", onChange);
  return () => window.removeEventListener("languagechange", onChange);
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const browserLanguage = useSyncExternalStore(subscribeToBrowserLanguage, getBrowserLanguage);
  const [choice, setChoice] = useState(getStoredLanguageChoice);
  const language = choice === "auto" ? browserLanguage ?? "en" : choice;
  const t = messages[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.appTitle;
  }, [language, t]);

  const handleChoice = (nextChoice: LanguageChoice) => {
    setChoice(nextChoice);
    storeLanguageChoice(nextChoice);
  };

  return (
    <LanguageContext.Provider
      value={{ language, t, choice, setChoice: handleChoice, browserLanguage }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
