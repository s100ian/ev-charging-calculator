import React, { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { languages } from "../i18n/language";
import LanguageDialog from "./LanguageDialog";

const LanguageSwitcher: React.FC = () => {
  const { language, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const { shortName } = languages.find(({ code }) => code === language)!;

  return (
    <div className="language-switcher">
      <button
        type="button"
        className="language-button"
        aria-haspopup="dialog"
        aria-label={`${shortName}. ${t.languageButton}`}
        onClick={() => setIsOpen(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span>{shortName}</span>
      </button>
      {isOpen && <LanguageDialog onClose={() => setIsOpen(false)} />}
    </div>
  );
};

export default LanguageSwitcher;
