import React from "react";
import { useLanguage } from "../context/LanguageContext";
import type { TariffProblem } from "../utils/tariff";
import CollapsibleSection from "./CollapsibleSection";
import SliderField from "./SliderField";

interface CarInfoProps {
  carId: number;
  name: string;
  onEdit: () => void;
  usableCapacity: number;
  setUsableCapacity: (value: number) => void;
  consumption: number;
  setConsumption: (value: number) => void;
  totalRange: number;
  /** At the day price when there are two; null when the tariff is incomplete. */
  costPer100Km: number | null;
  /** Null with a single price. */
  nightCostPer100Km: number | null;
  /** Why there is no cost. */
  tariffProblem: TariffProblem | null;
  currencySymbol: string;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
}

const CarInfo: React.FC<CarInfoProps> = ({
  carId,
  name,
  onEdit,
  usableCapacity,
  setUsableCapacity,
  consumption,
  setConsumption,
  totalRange,
  costPer100Km,
  nightCostPer100Km,
  tariffProblem,
  currencySymbol,
  isExpanded,
  setIsExpanded,
}) => {
  const { t } = useLanguage();
  const formatPrice = (value: number) => t.money(value.toFixed(2), currencySymbol);

  const handleDecrement = (
    setter: (value: number) => void,
    value: number,
    min: number
  ) => {
    setter(Math.max(min, value - 1));
  };

  const handleIncrement = (
    setter: (value: number) => void,
    value: number,
    max: number
  ) => {
    setter(Math.min(max, value + 1));
  };

  return (
    <CollapsibleSection
      title={t.carInformation}
      name="car-info"
      id={`car-info-${carId}`}
      subheader={
        <div className="car-name-row">
          <h3>{name}</h3>
          <button
            type="button"
            className="edit-car-button"
            aria-label={t.editCarNamed(name)}
            onClick={onEdit}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />
            </svg>
          </button>
        </div>
      }
      summary={[
        { label: t.battery, value: `${usableCapacity} kWh` },
        { label: t.consumption, value: t.consumptionValue(consumption) },
      ]}
      isExpanded={isExpanded}
      setIsExpanded={setIsExpanded}
    >
      <SliderField
        groupTestId="usable-capacity-group"
        label={t.usableCapacityLabel}
        value={usableCapacity}
        sliderId={`usable-capacity-slider-${carId}`}
        sliderTestId="usable-capacity-slider"
        min={5}
        max={200}
        onSliderChange={setUsableCapacity}
        onDecrement={() => handleDecrement(setUsableCapacity, usableCapacity, 5)}
        onIncrement={() => handleIncrement(setUsableCapacity, usableCapacity, 200)}
      />
      <SliderField
        groupTestId="consumption-group"
        label={t.consumptionLabel}
        value={consumption}
        sliderId={`consumption-slider-${carId}`}
        sliderTestId="consumption-slider"
        min={5}
        max={50}
        onSliderChange={setConsumption}
        onDecrement={() => handleDecrement(setConsumption, consumption, 5)}
        onIncrement={() => handleIncrement(setConsumption, consumption, 50)}
      />
      <p className="car-info-result" data-testid="total-range">
        <span>{t.totalRange}</span>
        <strong>{totalRange.toFixed(0)} km</strong>
      </p>
      <p className="car-info-result" data-testid="cost-per-100-km">
        <span>{t.costPer100Km}</span>
        {costPer100Km === null ? (
          <span>{tariffProblem && t.costProblems[tariffProblem]}</span>
        ) : nightCostPer100Km === null ? (
          <strong>{formatPrice(costPer100Km)}</strong>
        ) : (
          <strong className="car-info-result-lines">
            <span>{t.dayPrice(formatPrice(costPer100Km))}</span>{" "}
            <span>{t.nightPrice(formatPrice(nightCostPer100Km))}</span>
          </strong>
        )}
      </p>
    </CollapsibleSection>
  );
};

export default CarInfo;
