import React, { useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { MINUTE_STEP, type PlanMessage } from "../utils/departure";
import Dialog from "./Dialog";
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

  const close = () => dialogRef.current!.close();

  const confirm = () => {
    // Enter on a wheel confirms too, so a disabled button is not enough
    if (!isAllowed) return;

    onConfirm(time);
    close();
  };

  return (
    <Dialog ref={dialogRef} className="time-dialog" title={title} onClose={onClose}>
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
      <div className="dialog-actions">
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
    </Dialog>
  );
};

export default TimeWheelDialog;
