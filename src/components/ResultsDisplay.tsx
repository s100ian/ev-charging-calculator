import React from "react";
import Tile from "./Tile";
import TileGrid from "./TileGrid";

interface ResultsDisplayProps {
  currentSoC: number;
  currentRange: number;
  chargingPower: number;
  chargingSpeedPercent: number;
  chargingSpeedKm: number;
  totalRange: number;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  currentSoC,
  currentRange,
  chargingPower,
  chargingSpeedPercent,
  chargingSpeedKm,
  totalRange,
}) => {
  return (
    <TileGrid title="Results">
      <Tile label="Current range" value={`${currentRange.toFixed(0)} km`}>
        <div className="battery-container">
          <div
            className="battery-level"
            style={{
              width: `${currentSoC}%`,
              backgroundColor: getBatteryColor(currentSoC),
            }}
          />
        </div>
      </Tile>
      <Tile label="Charging power" value={`${chargingPower.toFixed(2)} kW`} />
      <Tile label="Current charging speed" value={`${chargingSpeedPercent.toFixed(1)} %/h`} />
      <Tile label="Current charging speed" value={`${chargingSpeedKm.toFixed(1)} km/h`} />
      <Tile label="Total range" value={`${totalRange.toFixed(0)} km`} />
    </TileGrid>
  );
};

const getBatteryColor = (soc: number): string => {
  if (soc < 20) return "#ff4d4d";
  if (soc < 80) return "#ffcc00";
  return "#4dff4d";
};

export default ResultsDisplay;
