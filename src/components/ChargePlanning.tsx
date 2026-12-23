import React from "react";
import SliderField from "./SliderField";

interface ChargePlanningProps {
  currentSoC: number;
  setCurrentSoC: (value: number) => void;
  targetSoC: number;
  setTargetSoC: (value: number) => void;
  departureTime: string;
  setDepartureTime: (value: string) => void;
}

const presetTargets = [60, 80, 100];

const MINUTE_STEP = 5;

const pad = (value: number) => String(value).padStart(2, "0");

const hourOptions = Array.from({ length: 24 }, (_, hour) => pad(hour));

const minuteOptions = Array.from({ length: 60 / MINUTE_STEP }, (_, index) =>
  pad(index * MINUTE_STEP)
);

const parseDepartureTime = (value: string) => {
  const match = /^(\d{2}):(\d{2})/.exec(value.trim());

  if (!match) {
    return { hour: "", minute: "" };
  }

  const minutes = Number(match[2]);
  const snappedMinutes = Math.floor(minutes / MINUTE_STEP) * MINUTE_STEP;

  return { hour: match[1], minute: pad(snappedMinutes) };
};

const ChargePlanning: React.FC<ChargePlanningProps> = ({
  currentSoC,
  setCurrentSoC,
  targetSoC,
  setTargetSoC,
  departureTime,
  setDepartureTime,
}) => {
  const minTargetSoC = Math.min(100, Math.max(0, Math.ceil(currentSoC)));

  const clampTargetSoC = (value: number) => {
    return Math.min(100, Math.max(minTargetSoC, value));
  };

  const handleCurrentSoCDecrement = () => {
    setCurrentSoC(Math.max(0, currentSoC - 1));
  };

  const handleCurrentSoCIncrement = () => {
    setCurrentSoC(Math.min(100, currentSoC + 1));
  };

  const handleTargetSoCChange = (value: number) => {
    setTargetSoC(clampTargetSoC(Math.round(value)));
  };

  const handleTargetSoCDecrement = () => {
    setTargetSoC(clampTargetSoC(targetSoC - 1));
  };

  const handleTargetSoCIncrement = () => {
    setTargetSoC(clampTargetSoC(targetSoC + 1));
  };

  const { hour: departureHour, minute: departureMinute } =
    parseDepartureTime(departureTime);

  const handleDepartureHourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const hour = e.target.value;

    setDepartureTime(hour === "" ? "" : `${hour}:${departureMinute || "00"}`);
  };

  const handleDepartureMinuteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (departureHour === "") {
      return;
    }

    setDepartureTime(`${departureHour}:${e.target.value}`);
  };

  return (
    <div className="input-section charge-planning-container">
      <h2>Charge Planning</h2>
      <SliderField
        groupTestId="current-soc-group"
        label="Current SoC (%)"
        value={currentSoC}
        sliderId="current-soc-slider"
        sliderTestId="current-soc-slider"
        min={0}
        max={100}
        onSliderChange={setCurrentSoC}
        onDecrement={handleCurrentSoCDecrement}
        onIncrement={handleCurrentSoCIncrement}
      />
      <SliderField
        groupTestId="target-soc-group"
        label="Target SoC (%)"
        value={targetSoC}
        sliderId="target-soc-slider"
        sliderTestId="target-soc-slider"
        min={minTargetSoC}
        max={100}
        onSliderChange={handleTargetSoCChange}
        onDecrement={handleTargetSoCDecrement}
        onIncrement={handleTargetSoCIncrement}
        quickSetGroupTestId="target-presets-group"
        quickSetLabel="Quick targets"
        quickSetAriaLabel="Quick target SoC presets"
        quickSetOptions={presetTargets.map((preset) => ({
          label: `${preset}`,
          value: clampTargetSoC(preset),
          disabled: preset < minTargetSoC,
        }))}
      />
      <div
        className="field-group"
        data-testid="departure-time-group"
        role="group"
        aria-labelledby="departure-time-label"
      >
        <label
          id="departure-time-label"
          className="field-label"
          htmlFor="departure-hour-select"
        >
          Departure time (optional)
        </label>
        <div className="time-select-row">
          <select
            id="departure-hour-select"
            className="text-input time-select"
            aria-label="Departure hour"
            value={departureHour}
            onChange={handleDepartureHourChange}
          >
            <option value="">--</option>
            {hourOptions.map((hour) => (
              <option key={hour} value={hour}>
                {hour}
              </option>
            ))}
          </select>
          <span className="time-select-separator" aria-hidden="true">
            :
          </span>
          <select
            id="departure-minute-select"
            className="text-input time-select"
            aria-label="Departure minute"
            value={departureMinute}
            onChange={handleDepartureMinuteChange}
            disabled={departureHour === ""}
          >
            {departureHour === "" && <option value="">--</option>}
            {minuteOptions.map((minute) => (
              <option key={minute} value={minute}>
                {minute}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="planner-helper-text">
        See how long it takes to reach your target and whether it will be ready before departure.
      </p>
    </div>
  );
};

export default ChargePlanning;
