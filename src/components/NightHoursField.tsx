import React, { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import type { PlanMessage } from "../utils/departure";
import { getNightLengthHours, type DayNightTariff } from "../utils/tariff";
import { formatDuration } from "../utils/time";
import TimeWheelDialog from "./TimeWheelDialog";

interface NightHoursFieldProps {
  dayNight: DayNightTariff;
  setDayNight: (value: DayNightTariff) => void;
}

const edges = [
  { key: "nightStart", label: "from", title: "nightStarts" },
  { key: "nightEnd", label: "to", title: "nightEnds" },
] as const;

const NightHoursField: React.FC<NightHoursFieldProps> = ({ dayNight, setDayNight }) => {
  const { t } = useLanguage();
  const [openKey, setOpenKey] = useState<"nightStart" | "nightEnd" | null>(null);
  const openEdge = edges.find(({ key }) => key === openKey);
  const { nightStart, nightEnd } = dayNight;

  // The length is always finite, so there is always a text
  const formatNightLength = (start: string, end: string) =>
    formatDuration(getNightLengthHours(start, end), t)!;

  const describeTime = (time: string): PlanMessage => {
    const night = { nightStart, nightEnd, [openKey!]: time };

    if (night.nightStart === night.nightEnd) {
      return { text: t.nightIsEmpty, isWarning: true };
    }

    const length = formatNightLength(night.nightStart, night.nightEnd);

    return {
      text:
        openKey === "nightStart"
          ? t.nightLengthUntil(length, nightEnd)
          : t.nightLengthFrom(length, nightStart),
      isWarning: false,
    };
  };

  return (
    <div
      className="field-group"
      data-testid="night-hours-group"
      role="group"
      aria-labelledby="night-hours-label"
    >
      <span id="night-hours-label" className="field-label">
        {t.nightHours}
      </span>
      <div className="two-columns">
        {edges.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className="departure-button night-hour-button"
            aria-haspopup="dialog"
            onClick={() => setOpenKey(key)}
          >
            <span>{t[label]}</span> {dayNight[key]}
          </button>
        ))}
      </div>
      <p className="tariff-hint" aria-live="polite">
        {t.nightLength(formatNightLength(nightStart, nightEnd))}
      </p>
      {openEdge && (
        <TimeWheelDialog
          title={t[openEdge.title]}
          initialTime={dayNight[openEdge.key]}
          describeTime={describeTime}
          isTimeAllowed={(time) =>
            time !== (openEdge.key === "nightStart" ? nightEnd : nightStart)
          }
          onConfirm={(time) => setDayNight({ ...dayNight, [openEdge.key]: time })}
          onClose={() => setOpenKey(null)}
        />
      )}
    </div>
  );
};

export default NightHoursField;
