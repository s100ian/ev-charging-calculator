import React from "react";
import { useLanguage } from "../context/LanguageContext";
import { languages } from "../i18n/language";

const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  // With two languages there is only one to switch to, so the button names it
  const other = languages.find(({ code }) => code !== language)!;

  return (
    <button
      type="button"
      className="language-button"
      lang={other.code}
      aria-label={other.switchLabel}
      onClick={() => setLanguage(other.code)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </svg>
      <span>{other.shortName}</span>
    </button>
  );
};

export default LanguageSwitcher;
