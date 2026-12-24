import React, { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { describeDeparture } from "../utils/departure";
import TimeWheelDialog from "./TimeWheelDialog";

interface DepartureTimeFieldProps {
  departureTime: string;
  setDepartureTime: (value: string) => void;
  recentDepartureTimes: string[];
  nowMs: number;
  timeToTargetHours: number;
  targetSoC: number;
}

const DepartureTimeField: React.FC<DepartureTimeFieldProps> = ({
  departureTime,
  setDepartureTime,
  recentDepartureTimes,
  nowMs,
  timeToTargetHours,
  targetSoC,
}) => {
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const describeTime = (time: string) =>
    describeDeparture(time, nowMs, timeToTargetHours, targetSoC, t);
  const message = describeTime(departureTime);

  const renderChoice = (time: string, label: string, className = "") => {
    const isActive = departureTime === time;

    return (
      <button
        key={label}
        type="button"
        className={`departure-button${isActive ? " departure-button--active" : ""}${className}`}
        aria-pressed={isActive}
        onClick={() => setDepartureTime(time)}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      className="field-group"
      data-testid="departure-time-group"
      role="group"
      aria-labelledby="departure-time-label"
    >
      <span id="departure-time-label" className="field-label">
        {t.departureTime}
      </span>
      <div className="departure-buttons">
        {renderChoice("", t.noDepartureTime, " departure-button--wide")}
        {/* In clock order, so the buttons do not swap places when one is used */}
        {[...recentDepartureTimes].sort().map((time) => renderChoice(time, time))}
        <button
          type="button"
          className="departure-button"
          aria-haspopup="dialog"
          onClick={() => setIsDialogOpen(true)}
        >
          {t.otherTime}
        </button>
      </div>
      <p
        className={`departure-hint${message.isWarning ? " departure-hint--warning" : ""}`}
        data-testid="departure-hint"
        aria-live="polite"
      >
        {message.text}
      </p>
      {isDialogOpen && (
        <TimeWheelDialog
          title={t.departureTime}
          initialTime={departureTime || recentDepartureTimes[0]}
          describeTime={describeTime}
          onConfirm={setDepartureTime}
          onClose={() => setIsDialogOpen(false)}
        />
      )}
    </div>
  );
};

export default DepartureTimeField;
