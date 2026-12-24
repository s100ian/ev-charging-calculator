import React from "react";
import type { PlanMessage } from "../utils/departure";
import type { SocTimeline } from "../utils/calculations";
import { formatCurrency } from "../utils/currency";
import { formatDuration } from "../utils/time";
import type { CostBreakdown, DayNightTariff } from "../utils/tariff";
import CostByTariff from "./CostByTariff";
import SocTimelineChart from "./SocTimelineChart";
import Tile from "./Tile";
import TileGrid from "./TileGrid";

interface ResultsDisplayProps {
  currentSoC: number;
  currentRange: number;
  chargingSpeedPercent: number;
  chargingSpeedKm: number;
  energyToTargetKwh: number;
  /** Null when it cannot be calculated. */
  targetCost: number | null;
  /** Why there is no cost. */
  costProblem: string | null;
  /** Null with a single price, or when there is no cost to split. */
  costBreakdown: CostBreakdown | null;
  /** Null with a single price. */
  nightHours: Pick<DayNightTariff, "nightStart" | "nightEnd"> | null;
  currencySymbol: string;
  timeToTargetHours: number;
  slowPhaseHours: number;
  /** Days are null when they are today. */
  startChargingDay: string | null;
  startChargingLabel: string | null;
  readyAtDay: string | null;
  readyAtLabel: string | null;
  rangeAtTargetKm: number | null;
  rangeAddedKm: number | null;
  planningSummary: PlanMessage;
  /** Null when there is no charging to plot. */
  socTimeline: SocTimeline | null;
  hasDepartureTime: boolean;
  nowMs: number;
  usableCapacity: number;
  consumption: number;
}

const getBatteryColor = (soc: number): string => {
  if (soc < 20) return "#ff4d4d";
  if (soc < 80) return "#ffcc00";
  return "#4dff4d";
};

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  currentSoC,
  currentRange,
  chargingSpeedPercent,
  chargingSpeedKm,
  energyToTargetKwh,
  targetCost,
  costProblem,
  costBreakdown,
  nightHours,
  currencySymbol,
  timeToTargetHours,
  slowPhaseHours,
  startChargingDay,
  startChargingLabel,
  readyAtDay,
  readyAtLabel,
  rangeAtTargetKm,
  rangeAddedKm,
  planningSummary,
  socTimeline,
  hasDepartureTime,
  nowMs,
  usableCapacity,
  consumption,
}) => {
  const timeToTarget = formatDuration(timeToTargetHours);

  const header = (
    <>
      <p
        className={`planning-summary ${
          planningSummary.isWarning ? "planning-summary--warning" : "planning-summary--success"
        }`}
      >
        {planningSummary.text}
      </p>
      {socTimeline && (
        <SocTimelineChart
          timeline={socTimeline}
          hasDepartureTime={hasDepartureTime}
          nowMs={nowMs}
          usableCapacity={usableCapacity}
          consumption={consumption}
          nightHours={nightHours}
        />
      )}
      {slowPhaseHours > 0 && Number.isFinite(slowPhaseHours) && (
        <p className="planning-note" data-testid="slow-phase-note">
          The last 1% charges slowly and takes about {formatDuration(slowPhaseHours)}.
        </p>
      )}
    </>
  );

  return (
    <TileGrid
      title="Results"
      testId="results"
      header={header}
      footer={
        costBreakdown && (
          <CostByTariff breakdown={costBreakdown} currencySymbol={currencySymbol} />
        )
      }
    >
      <Tile
        label="Start charging"
        value={startChargingLabel ?? "—"}
        placeholder={startChargingLabel === null}
      >
        {startChargingDay}
      </Tile>
      <Tile
        label="Ready at"
        value={readyAtLabel ?? "—"}
        placeholder={readyAtLabel === null}
      >
        {readyAtDay}
      </Tile>
      <Tile
        label="Time to target"
        value={timeToTarget ?? "—"}
        placeholder={timeToTarget === null}
      />
      <Tile label="Charging speed" value={`${chargingSpeedPercent.toFixed(1)} %/h`}>
        {`${chargingSpeedKm.toFixed(1)} km/h`}
      </Tile>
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
      <Tile
        label="Range at target"
        value={rangeAtTargetKm === null ? "—" : `${rangeAtTargetKm.toFixed(0)} km`}
        placeholder={rangeAtTargetKm === null}
      >
        {rangeAddedKm !== null && `+${rangeAddedKm.toFixed(0)} km`}
      </Tile>
      <Tile label="Energy needed" value={`${energyToTargetKwh.toFixed(1)} kWh`} />
      <Tile
        label="Cost to target"
        value={targetCost === null ? "—" : formatCurrency(targetCost, currencySymbol)}
        placeholder={targetCost === null}
      >
        {targetCost === null
          ? costProblem
          : costBreakdown &&
            `avg ${currencySymbol}${costBreakdown.averagePricePerKwh.toFixed(3)}/kWh`}
      </Tile>
    </TileGrid>
  );
};

export default ResultsDisplay;
