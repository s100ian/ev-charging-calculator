import React from "react";
import { useLanguage } from "../context/LanguageContext";
import DepartureTimeField from "./DepartureTimeField";
import SliderField from "./SliderField";

interface ChargePlanningProps {
  /** Only with several cars. */
  carName?: string;
  currentSoC: number;
  setCurrentSoC: (value: number) => void;
  targetSoC: number;
  setTargetSoC: (value: number) => void;
  departureTime: string;
  setDepartureTime: (value: string) => void;
  recentDepartureTimes: string[];
  nowMs: number;
  timeToTargetHours: number;
}

const presetTargets = [60, 80, 100];

const ChargePlanning: React.FC<ChargePlanningProps> = ({
  carName,
  currentSoC,
  setCurrentSoC,
  targetSoC,
  setTargetSoC,
  departureTime,
  setDepartureTime,
  recentDepartureTimes,
  nowMs,
  timeToTargetHours,
}) => {
  const { t } = useLanguage();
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

  return (
    <div className="input-section charge-planning-container">
      <h2>
        {t.chargePlanning}
        {carName && ` · ${carName}`}
      </h2>
      <SliderField
        groupTestId="current-soc-group"
        label={t.currentSoC}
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
        label={t.targetSoC}
        value={targetSoC}
        sliderId="target-soc-slider"
        sliderTestId="target-soc-slider"
        min={minTargetSoC}
        max={100}
        onSliderChange={handleTargetSoCChange}
        onDecrement={handleTargetSoCDecrement}
        onIncrement={handleTargetSoCIncrement}
        quickSetGroupTestId="target-presets-group"
        quickSetAriaLabel={t.targetPresets}
        quickSetOptions={presetTargets.map((preset) => ({
          label: `${preset}`,
          value: clampTargetSoC(preset),
          disabled: preset < minTargetSoC,
        }))}
      />
      <DepartureTimeField
        departureTime={departureTime}
        setDepartureTime={setDepartureTime}
        recentDepartureTimes={recentDepartureTimes}
        nowMs={nowMs}
        timeToTargetHours={timeToTargetHours}
        targetSoC={targetSoC}
      />
      <p className="planner-helper-text">
        {t.planningHelp}
      </p>
    </div>
  );
};

export default ChargePlanning;
