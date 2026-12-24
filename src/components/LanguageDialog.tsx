import React, { useLayoutEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { type LanguageChoice, languages } from "../i18n/language";

interface LanguageDialogProps {
  onClose: () => void;
}

const LanguageDialog: React.FC<LanguageDialogProps> = ({ onClose }) => {
  const { t, choice, setChoice, browserLanguage } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;

    if (!dialog.open) {
      dialog.showModal();
      selectedRef.current!.focus();
    }
  }, []);

  // Closing the dialog itself, rather than removing it, returns focus to the button that opened it.
  const close = () => dialogRef.current!.close();

  const options: { value: LanguageChoice; name: string; hint?: string; lang?: string }[] = [
    {
      value: "auto",
      name: t.languageAuto,
      hint: browserLanguage
        ? t.languageSameAsBrowser(t.languageNames[browserLanguage])
        : t.languageNotAvailable,
    },
    ...languages.map(({ code, name }) => ({ value: code, name, lang: code })),
  ];

  return (
    <dialog
      ref={dialogRef}
      className="time-dialog"
      aria-labelledby="language-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        // The content covers the whole dialog, so only the backdrop hits the dialog itself.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="time-dialog-content">
        <h3 id="language-dialog-title">{t.language}</h3>
        <div className="language-options">
          {options.map(({ value, name, hint, lang }) => {
            const isSelected = value === choice;

            return (
              <button
                key={value}
                ref={isSelected ? selectedRef : undefined}
                type="button"
                lang={lang}
                className={`language-option${isSelected ? " language-option--active" : ""}`}
                aria-pressed={isSelected}
                onClick={() => {
                  setChoice(value);
                  close();
                }}
              >
                <span>
                  {name}
                  {hint && <small>{hint}</small>}
                </span>
                {isSelected && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
        <button type="button" className="departure-button language-close" onClick={close}>
          {t.close}
        </button>
      </div>
    </dialog>
  );
};

export default LanguageDialog;
