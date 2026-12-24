import React from "react";
import { useLanguage } from "../context/LanguageContext";
import {
  supportedCurrencySymbols,
  SupportedCurrencySymbol,
} from "../utils/currency";
import type { DayNightTariff, TariffProblem } from "../utils/tariff";
import NightHoursField from "./NightHoursField";
import TariffPeriod from "./TariffPeriod";

interface ChargingCostProps {
  pricePerKwh: string;
  setPricePerKwh: (value: string) => void;
  dayNight: DayNightTariff;
  setDayNight: (value: DayNightTariff) => void;
  /** Why there is no cost; null when every price is set. */
  tariffProblem: TariffProblem | null;
  currencySymbol: SupportedCurrencySymbol;
  setCurrencySymbol: (value: SupportedCurrencySymbol) => void;
  embedded?: boolean;
}

const ChargingCost: React.FC<ChargingCostProps> = ({
  pricePerKwh,
  setPricePerKwh,
  dayNight,
  setDayNight,
  tariffProblem,
  currencySymbol,
  setCurrencySymbol,
  embedded = false,
}) => {
  const { t } = useLanguage();

  const setNightPrice = (nightPricePerKwh: string) =>
    setDayNight({ ...dayNight, nightPricePerKwh });

  const renderPriceInput = (
    id: string,
    placeholder: string,
    value: string,
    setValue: (value: string) => void
  ) => (
    <input
      id={id}
      className="text-input text-input--joined"
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder={t.decimal(placeholder)}
      value={t.decimal(value)}
      aria-describedby={dayNight.isEnabled && tariffProblem ? "tariff-problem" : undefined}
      onChange={(e) => {
        // Accept a comma as the decimal separator (e.g. iOS keypads in
        // comma-decimal locales) and store it as a dot.
        const nextValue = e.target.value.replace(",", ".");

        if (/^\d*\.?\d*$/.test(nextValue)) {
          setValue(nextValue);
        }
      }}
    />
  );

  const renderCurrencyButtons = (className: string) => (
    <div className={className} role="group" aria-label={t.currencySymbol}>
      {supportedCurrencySymbols.map((option) => (
        <button
          key={option}
          type="button"
          className={`currency-button${currencySymbol === option ? " currency-button--active" : ""}`}
          aria-pressed={currencySymbol === option}
          onClick={() => setCurrencySymbol(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );

  const singlePrice = (
    <div className="field-group" data-testid="price-per-kwh-group">
      <label className="field-label" htmlFor="price-per-kwh-input">
        {t.fixedTariffLabel(currencySymbol)}
      </label>
      <div className="text-input-wrapper text-input-wrapper--joined">
        {renderPriceInput("price-per-kwh-input", "0.25", pricePerKwh, setPricePerKwh)}
        {renderCurrencyButtons("currency-button-group currency-button-group--joined")}
      </div>
    </div>
  );

  const dayAndNightPrices = (
    <>
      <div
        className="field-group"
        data-testid="day-night-prices-group"
        role="group"
        aria-labelledby="day-night-prices-label"
      >
        <div className="price-header">
          <span id="day-night-prices-label" className="field-label">
            {t.priceLabel(currencySymbol)}
          </span>
          {renderCurrencyButtons("unit-toggle")}
        </div>
        <div className="two-columns">
          <div>
            <label className="field-label tariff-period" htmlFor="price-per-kwh-input">
              <TariffPeriod period="day" />
              <span className="visually-hidden"> {t.pricePerKwh}</span>
            </label>
            <div className="text-input-wrapper text-input-wrapper--joined">
              {renderPriceInput("price-per-kwh-input", "0.25", pricePerKwh, setPricePerKwh)}
            </div>
          </div>
          <div>
            <label
              className="field-label tariff-period tariff-period--night"
              htmlFor="night-price-per-kwh-input"
            >
              <TariffPeriod period="night" />
              <span className="visually-hidden"> {t.pricePerKwh}</span>
            </label>
            <div className="text-input-wrapper text-input-wrapper--joined">
              {renderPriceInput(
                "night-price-per-kwh-input",
                "0.10",
                dayNight.nightPricePerKwh,
                setNightPrice
              )}
            </div>
          </div>
        </div>
        {tariffProblem !== null && (
          <p id="tariff-problem" className="tariff-hint tariff-hint--warning" role="status">
            {t.missingPriceHints[tariffProblem]}
          </p>
        )}
      </div>
      <NightHoursField dayNight={dayNight} setDayNight={setDayNight} />
    </>
  );

  const controls = (
    <div className="charging-cost-controls">
      <div className="field-group" role="group" aria-labelledby="tariff-mode-label">
        <span id="tariff-mode-label" className="field-label">
          {t.electricityTariff}
        </span>
        <div className="two-columns">
          {[
            { label: t.singlePrice, isEnabled: false },
            { label: t.dayAndNight, isEnabled: true },
          ].map(({ label, isEnabled }) => (
            <button
              key={label}
              type="button"
              className={`departure-button${dayNight.isEnabled === isEnabled ? " departure-button--active" : ""}`}
              aria-pressed={dayNight.isEnabled === isEnabled}
              onClick={() => setDayNight({ ...dayNight, isEnabled })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {dayNight.isEnabled ? dayAndNightPrices : singlePrice}
    </div>
  );

  if (embedded) {
    return controls;
  }

  return (
    <div className="input-section charging-cost-container">
      <h2>{t.chargingCost}</h2>
      {controls}
    </div>
  );
};

export default ChargingCost;
