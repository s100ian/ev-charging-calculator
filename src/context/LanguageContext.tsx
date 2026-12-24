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
  getStoredLanguage,
  type Language,
  messages,
  storeLanguage,
} from "../i18n/language";

interface LanguageContextType {
  /** The language in use. */
  language: Language;
  t: Messages;
  /** Remembers the language, which then no longer follows the browser. */
  setLanguage: (language: Language) => void;
}

// Components work without a provider, in English
const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  t: messages.en,
  setLanguage: () => {},
});

const getBrowserLanguage = () => findSupportedLanguage(navigator.languages);

const subscribeToBrowserLanguage = (onChange: () => void) => {
  window.addEventListener("languagechange", onChange);
  return () => window.removeEventListener("languagechange", onChange);
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const browserLanguage = useSyncExternalStore(subscribeToBrowserLanguage, getBrowserLanguage);
  const [chosenLanguage, setChosenLanguage] = useState(getStoredLanguage);
  const language = chosenLanguage ?? browserLanguage ?? "en";
  const t = messages[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.appTitle;
  }, [language, t]);

  const setLanguage = (nextLanguage: Language) => {
    setChosenLanguage(nextLanguage);
    storeLanguage(nextLanguage);
  };

  return (
    <LanguageContext.Provider value={{ language, t, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
