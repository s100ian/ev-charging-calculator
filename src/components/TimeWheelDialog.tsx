import React, { useLayoutEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { MINUTE_STEP, type PlanMessage } from "../utils/departure";
import TimeWheel from "./TimeWheel";

interface TimeWheelDialogProps {
  title: string;
  initialTime: string;
  describeTime: (time: string) => PlanMessage;
  /** Times that cannot be chosen; by default all can. */
  isTimeAllowed?: (time: string) => boolean;
  onConfirm: (time: string) => void;
  onClose: () => void;
}

const steps = (end: number, step: number) =>
  Array.from({ length: end / step }, (_, index) => String(index * step).padStart(2, "0"));

const hourValues = steps(24, 1);
const minuteValues = steps(60, MINUTE_STEP);

const TimeWheelDialog: React.FC<TimeWheelDialogProps> = ({
  title,
  initialTime,
  describeTime,
  isTimeAllowed = () => true,
  onConfirm,
  onClose,
}) => {
  const { t } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [initialHour, initialMinute] = initialTime.split(":");
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const time = `${hour}:${minute}`;
  const message = describeTime(time);
  const isAllowed = isTimeAllowed(time);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;

    if (!dialog.open) {
      dialog.showModal();
    }
  }, []);

  // Closing the dialog itself, rather than removing it, returns focus to the button that opened it.
  const close = () => dialogRef.current!.close();

  const confirm = () => {
    // Enter on a wheel confirms too, so a disabled button is not enough
    if (!isAllowed) return;

    onConfirm(time);
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="time-dialog"
      aria-labelledby="time-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        // The content covers the whole dialog, so only the backdrop hits the dialog itself.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="time-dialog-content">
        <h3 id="time-dialog-title">{title}</h3>
        <div className="time-dialog-value" aria-hidden="true">
          {time}
        </div>
        <p
          className={`departure-hint${message.isWarning ? " departure-hint--warning" : ""}`}
          aria-live="polite"
        >
          {message.text}
        </p>
        <div className="time-wheels">
          <TimeWheel
            label={t.hour}
            values={hourValues}
            value={hour}
            onChange={setHour}
            onConfirm={confirm}
          />
          <TimeWheel
            label={t.minutes}
            values={minuteValues}
            value={minute}
            onChange={setMinute}
            onConfirm={confirm}
          />
        </div>
        <div className="time-dialog-actions">
          <button type="button" className="departure-button" onClick={close}>
            {t.cancel}
          </button>
          <button
            type="button"
            className="departure-button departure-button--active"
            disabled={!isAllowed}
            onClick={confirm}
          >
            {t.done}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default TimeWheelDialog;
