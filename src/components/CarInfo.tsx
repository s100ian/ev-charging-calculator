import React from "react";
import SliderField from "./SliderField";

interface CarInfoProps {
  usableCapacity: number;
  setUsableCapacity: (value: number) => void;
  consumption: number;
  setConsumption: (value: number) => void;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
}

const CarInfo: React.FC<CarInfoProps> = ({
  usableCapacity,
  setUsableCapacity,
  consumption,
  setConsumption,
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
    <div className="input-section car-info-container">
      <h2>
        <button
          type="button"
          className="section-toggle"
          aria-expanded={isExpanded}
          aria-controls="car-info-fields"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          Car Information
          <svg
            className="section-toggle-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h2>
      {!isExpanded && (
        <div className="section-summary" data-testid="car-info-summary">
          <span>
            <span className="section-summary-label">Battery</span>{" "}
            {usableCapacity} kWh
          </span>
          <span>
            <span className="section-summary-label">Consumption</span>{" "}
            {consumption} kWh/100km
          </span>
        </div>
      )}
      <div id="car-info-fields" hidden={!isExpanded}>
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
      </div>
    </div>
  );
};

export default CarInfo;
