import React from "react";
import { formatCurrency } from "../utils/currency";
import CollapsibleSection from "./CollapsibleSection";
import SliderField from "./SliderField";

interface CarInfoProps {
  usableCapacity: number;
  setUsableCapacity: (value: number) => void;
  consumption: number;
  setConsumption: (value: number) => void;
  totalRange: number;
  /** Null when no tariff is set. */
  costPer100Km: number | null;
  currencySymbol: string;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
}

const CarInfo: React.FC<CarInfoProps> = ({
  usableCapacity,
  setUsableCapacity,
  consumption,
  setConsumption,
  totalRange,
  costPer100Km,
  currencySymbol,
  isExpanded,
  setIsExpanded,
}) => {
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
      title="Car Information"
      name="car-info"
      summary={[
        { label: "Battery", value: `${usableCapacity} kWh` },
        { label: "Consumption", value: `${consumption} kWh/100km` },
      ]}
      isExpanded={isExpanded}
      setIsExpanded={setIsExpanded}
    >
      <SliderField
        groupTestId="usable-capacity-group"
        label="Usable battery capacity (kWh)"
        value={usableCapacity}
        sliderId="usable-capacity-slider"
        sliderTestId="usable-capacity-slider"
        min={5}
        max={200}
        onSliderChange={setUsableCapacity}
        onDecrement={() => handleDecrement(setUsableCapacity, usableCapacity, 5)}
        onIncrement={() => handleIncrement(setUsableCapacity, usableCapacity, 200)}
      />
      <SliderField
        groupTestId="consumption-group"
        label="Consumption (kWh/100km)"
        value={consumption}
        sliderId="consumption-slider"
        sliderTestId="consumption-slider"
        min={5}
        max={50}
        onSliderChange={setConsumption}
        onDecrement={() => handleDecrement(setConsumption, consumption, 5)}
        onIncrement={() => handleIncrement(setConsumption, consumption, 50)}
      />
      <p className="car-info-result" data-testid="total-range">
        <span>Total range</span>
        <strong>{totalRange.toFixed(0)} km</strong>
      </p>
      <p className="car-info-result" data-testid="cost-per-100-km">
        <span>Cost per 100 km</span>
        {costPer100Km === null ? (
          <span>No tariff set</span>
        ) : (
          <strong>{formatCurrency(costPer100Km, currencySymbol)}</strong>
        )}
      </p>
    </CollapsibleSection>
  );
};

export default CarInfo;
