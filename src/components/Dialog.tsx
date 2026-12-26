import React, { useId, useLayoutEffect } from "react";

interface DialogProps {
  /**
   * Close the dialog through this, rather than by removing it: that returns focus to
   * the button that opened it.
   */
  ref: React.RefObject<HTMLDialogElement | null>;
  title: string;
  className?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** A modal dialog, open for as long as it is rendered. Escape and the backdrop close it. */
const Dialog: React.FC<DialogProps> = ({ ref, title, className = "", onClose, children }) => {
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;

    if (!dialog.open) {
      dialog.showModal();
    }
  }, [ref]);

  return (
    <dialog
      ref={ref}
      className={`app-dialog ${className}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // The content covers the whole dialog, so only the backdrop hits the dialog itself.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="app-dialog-content">
        <h3 id={titleId}>{title}</h3>
        {children}
      </div>
    </dialog>
  );
};

export default Dialog;
