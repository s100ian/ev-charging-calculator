import React, { useLayoutEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { languages } from "../i18n/language";

interface LanguageDialogProps {
  onClose: () => void;
}

const LanguageDialog: React.FC<LanguageDialogProps> = ({ onClose }) => {
  const { language, setLanguage, t } = useLanguage();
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
          {languages.map(({ code, name }) => {
            const isSelected = code === language;

            return (
              <button
                key={code}
                ref={isSelected ? selectedRef : undefined}
                type="button"
                lang={code}
                className={`language-option${isSelected ? " language-option--active" : ""}`}
                aria-pressed={isSelected}
                onClick={() => {
                  setLanguage(code);
                  close();
                }}
              >
                {name}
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
