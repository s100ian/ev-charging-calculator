import React, { useState } from "react";
import ChargingCost from "./ChargingCost";
import CollapsibleSection from "./CollapsibleSection";
import SliderField from "./SliderField";
import { useLanguage } from "../context/LanguageContext";
import type { DayNightTariff, TariffProblem } from "../utils/tariff";
import { SupportedCurrencySymbol } from "../utils/currency";

// Charging power and current are two views of the same value. The app models
// single-phase AC charging at 230 V, so kW = A × 230 ÷ 1000 (and vice versa).
const SINGLE_PHASE_VOLTAGE = 230;
const MAX_CHARGING_POWER_KW = 7.4;
const MAX_CHARGING_AMPS = 32;

type ChargingPowerUnit = "kW" | "A";

const kwToAmps = (kw: number) => (kw * 1000) / SINGLE_PHASE_VOLTAGE;
const ampsToKw = (amps: number) => (amps * SINGLE_PHASE_VOLTAGE) / 1000;

const quickSetPowerOptionsKw = [2.3, 4.6, 7.4] as const;
const quickSetPowerOptionsAmps = [10, 16, 32] as const;

const getInitialUnit = (): ChargingPowerUnit => {
  try {
    return localStorage.getItem("chargingPowerUnit") === "A" ? "A" : "kW";
  } catch {
    return "kW";
  }
};

interface ChargingDetailsProps {
  chargingPowerKw: number;
  setChargingPowerKw: (value: number) => void;
  pricePerKwh: string;
  setPricePerKwh: (value: string) => void;
  dayNight: DayNightTariff;
  setDayNight: (value: DayNightTariff) => void;
  /** Why there is no cost; null when every price is set. */
  tariffProblem: TariffProblem | null;
  currencySymbol: SupportedCurrencySymbol;
  setCurrencySymbol: (value: SupportedCurrencySymbol) => void;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
}

const ChargingDetails: React.FC<ChargingDetailsProps> = ({
  chargingPowerKw,
  setChargingPowerKw,
  pricePerKwh,
  setPricePerKwh,
  dayNight,
  setDayNight,
  tariffProblem,
  currencySymbol,
  setCurrencySymbol,
  isExpanded,
  setIsExpanded,
}) => {
  const { t } = useLanguage();
  const [unit, setUnit] = useState<ChargingPowerUnit>(getInitialUnit);

  const handleUnitChange = (nextUnit: ChargingPowerUnit) => {
    setUnit(nextUnit);
    try {
      localStorage.setItem("chargingPowerUnit", nextUnit);
    } catch {
      // Ignore persistence errors (e.g. private mode).
    }
  };

  const clampChargingPowerKw = (value: number) =>
    Math.min(MAX_CHARGING_POWER_KW, Math.max(0, value));
  const clampAmps = (value: number) =>
    Math.min(MAX_CHARGING_AMPS, Math.max(0, value));

  // kW is always the source of truth; amps is derived for display/editing.
  const amps = Math.round(kwToAmps(chargingPowerKw));

  const handleChargingPowerChange = (value: number) => {
    setChargingPowerKw(clampChargingPowerKw(parseFloat(value.toFixed(1))));
  };

  const handleChargingPowerDecrement = () => {
    setChargingPowerKw(clampChargingPowerKw(parseFloat((chargingPowerKw - 0.1).toFixed(1))));
  };

  const handleChargingPowerIncrement = () => {
    setChargingPowerKw(clampChargingPowerKw(parseFloat((chargingPowerKw + 0.1).toFixed(1))));
  };

  const setChargingPowerFromAmps = (value: number) => {
    setChargingPowerKw(clampChargingPowerKw(ampsToKw(clampAmps(value))));
  };

  const handleAmpsChange = (value: number) => {
    setChargingPowerFromAmps(Math.round(value));
  };

  const handleAmpsDecrement = () => {
    setChargingPowerFromAmps(amps - 1);
  };

  const handleAmpsIncrement = () => {
    setChargingPowerFromAmps(amps + 1);
  };

  const powerKwText = t.number(chargingPowerKw, 1);

  const powerKwDisplay = (
    <>
      {`${powerKwText} kW`}
      <span className="slider-value-hint">≈ {amps} A</span>
    </>
  );

  const ampsDisplay = (
    <>
      {`${amps} A`}
      <span className="slider-value-hint">≈ {powerKwText} kW</span>
    </>
  );

  const unitToggle = (
    <div
      className="unit-toggle"
      role="group"
      aria-label={t.chargingPowerUnit}
      data-testid="charging-power-unit-toggle"
    >
      {(["kW", "A"] as const).map((option) => (
        <button
          key={option}
          type="button"
          className={`unit-toggle-button${unit === option ? " unit-toggle-button--active" : ""}`}
          aria-pressed={unit === option}
          onClick={() => handleUnitChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );

  const chargingPowerSliderProps =
    unit === "A"
      ? {
          label: t.chargingCurrent,
          value: amps,
          displayValue: ampsDisplay,
          min: 0,
          max: MAX_CHARGING_AMPS,
          step: 1,
          onSliderChange: handleAmpsChange,
          onDecrement: handleAmpsDecrement,
          onIncrement: handleAmpsIncrement,
          quickSetAriaLabel: t.chargingCurrentQuickSet,
          quickSetOptions: quickSetPowerOptionsAmps.map((option) => ({
            label: `${option}`,
            value: option,
          })),
        }
      : {
          label: t.chargingPower,
          value: chargingPowerKw,
          displayValue: powerKwDisplay,
          min: 0,
          max: MAX_CHARGING_POWER_KW,
          step: 0.1,
          onSliderChange: handleChargingPowerChange,
          onDecrement: handleChargingPowerDecrement,
          onIncrement: handleChargingPowerIncrement,
          quickSetAriaLabel: t.chargingPowerQuickSet,
          quickSetOptions: quickSetPowerOptionsKw.map((option) => ({
            label: t.number(option, 1),
            value: option,
          })),
        };

  const powerSummary =
    unit === "A"
      ? `${amps} A (${powerKwText} kW)`
      : `${powerKwText} kW (${amps} A)`;
  const getTariffSummary = () => {
    if (tariffProblem !== null) return { value: t.costProblems[tariffProblem] };

    const dayPrice = t.money(pricePerKwh, currencySymbol);

    return dayNight.isEnabled
      ? {
          value: t.dayNightSummary(
            dayPrice,
            t.money(dayNight.nightPricePerKwh, currencySymbol)
          ),
        }
      : { label: t.tariff, value: `${dayPrice}/kWh` };
  };

  return (
    <CollapsibleSection
      title={t.chargingDetails}
      name="charging-details"
      summary={[
        { label: t.power, value: powerSummary },
        getTariffSummary(),
      ]}
      isExpanded={isExpanded}
      setIsExpanded={setIsExpanded}
    >
      <SliderField
        groupTestId="charging-power-group"
        headerAction={unitToggle}
        sliderId="charging-power-slider"
        sliderTestId="charging-power-slider"
        quickSetGroupTestId="charging-power-presets-group"
        {...chargingPowerSliderProps}
      />
      <ChargingCost
        pricePerKwh={pricePerKwh}
        setPricePerKwh={setPricePerKwh}
        dayNight={dayNight}
        setDayNight={setDayNight}
        tariffProblem={tariffProblem}
        currencySymbol={currencySymbol}
        setCurrencySymbol={setCurrencySymbol}
        embedded
      />
    </CollapsibleSection>
  );
};

export default ChargingDetails;
