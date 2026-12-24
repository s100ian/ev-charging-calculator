import React, { useLayoutEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { languages, type Language } from "../i18n/language";

const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  const { shortName } = languages.find(({ code }) => code === language)!;

  useLayoutEffect(() => {
    if (isOpen) selectedRef.current!.focus();
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current!.focus();
  };

  const handleSelect = (nextLanguage: Language) => {
    setLanguage(nextLanguage);
    close();
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    // Tab moved the focus on to the page
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);
  };

  return (
    <div
      className="language-switcher"
      onBlur={handleBlur}
      onKeyDown={(e) => {
        if (isOpen && e.key === "Escape") close();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="language-button"
        aria-expanded={isOpen}
        aria-label={`${shortName}. ${t.languageButton}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span>{shortName}</span>
      </button>
      {isOpen && (
        <>
          {/* A tap outside only closes the menu, without moving a slider below it */}
          <div className="language-backdrop" data-testid="language-backdrop" onClick={close} />
          <div className="language-menu" role="group" aria-label={t.language}>
            {languages.map(({ code, name }) => (
              <button
                key={code}
                ref={code === language ? selectedRef : undefined}
                type="button"
                lang={code}
                className="language-option"
                aria-pressed={code === language}
                onClick={() => handleSelect(code)}
              >
                {name}
                {code === language && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default LanguageSwitcher;
