import React, { useState } from "react";
import type { PlanMessage } from "../utils/departure";
import { getNightLengthHours, type DayNightTariff } from "../utils/tariff";
import { formatDuration } from "../utils/time";
import TimeWheelDialog from "./TimeWheelDialog";

interface NightHoursFieldProps {
  dayNight: DayNightTariff;
  setDayNight: (value: DayNightTariff) => void;
}

const edges = [
  { key: "nightStart", label: "From", title: "Night starts" },
  { key: "nightEnd", label: "To", title: "Night ends" },
] as const;

const NightHoursField: React.FC<NightHoursFieldProps> = ({ dayNight, setDayNight }) => {
  const [openKey, setOpenKey] = useState<"nightStart" | "nightEnd" | null>(null);
  const openEdge = edges.find(({ key }) => key === openKey);
  const { nightStart, nightEnd } = dayNight;

  const describeTime = (time: string): PlanMessage => {
    const night = { nightStart, nightEnd, [openKey!]: time };

    if (night.nightStart === night.nightEnd) {
      return { text: "Night would start and end at the same time.", isWarning: true };
    }

    const length = formatDuration(getNightLengthHours(night.nightStart, night.nightEnd));

    return {
      text:
        openKey === "nightStart"
          ? `Night lasts ${length}, until ${nightEnd}.`
          : `Night lasts ${length}, from ${nightStart}.`,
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
        Night hours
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
            <span>{label}</span> {dayNight[key]}
          </button>
        ))}
      </div>
      <p className="tariff-hint" aria-live="polite">
        Night lasts {formatDuration(getNightLengthHours(nightStart, nightEnd))}, the rest is day.
      </p>
      {openEdge && (
        <TimeWheelDialog
          title={openEdge.title}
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
