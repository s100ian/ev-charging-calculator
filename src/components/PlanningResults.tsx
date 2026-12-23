import React from "react";
import type { SocTimeline } from "../utils/calculations";
import SocTimelineChart from "./SocTimelineChart";
import Tile from "./Tile";
import TileGrid from "./TileGrid";

interface PlanningResultsProps {
  batteryEnergyToTargetKwh: number;
  wallEnergyToTargetKwh: number;
  timeToTargetHours: number;
  slowPhaseHours?: number;
  readyAtLabel: string | null;
  rangeAtTargetKm: number | null;
  rangeAddedKm: number | null;
  planningSummary: string | null;
  isTargetReachable: boolean;
  departureTime: string;
  isReachableByDeparture: boolean | null;
  socAtDeparturePercent: number | null;
  socShortfallPercent: number | null;
  socTimeline?: SocTimeline | null;
  startChargingLabel?: string | null;
  nowMs?: number;
  usableCapacity?: number;
  consumption?: number;
}

const formatDuration = (value: number, isReachable: boolean): string => {
  if (!isReachable || !Number.isFinite(value)) {
    return "—";
  }

  const totalMinutes = Math.max(0, Math.round(value * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
};

const formatEnergy = (value: number): string => {
  return `${value.toFixed(1)} kWh`;
};

const formatRange = (value: number | null): string => {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }

  return `${value.toFixed(0)} km`;
};

const formatPercentage = (value: number | null): string => {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }

  return `${value.toFixed(0)} %`;
};

const PlanningResults: React.FC<PlanningResultsProps> = ({
  batteryEnergyToTargetKwh,
  wallEnergyToTargetKwh,
  timeToTargetHours,
  slowPhaseHours = 0,
  readyAtLabel,
  rangeAtTargetKm,
  rangeAddedKm,
  planningSummary,
  isTargetReachable,
  departureTime,
  isReachableByDeparture,
  socAtDeparturePercent,
  socShortfallPercent,
  socTimeline = null,
  startChargingLabel = null,
  nowMs = 0,
  usableCapacity = 0,
  consumption = 0,
}) => {
  const hasDepartureConstraint = departureTime.trim() !== "";
  const showsStartCharging = hasDepartureConstraint && startChargingLabel !== null;

  const summary = planningSummary !== null ? (
    <p
      className={`planning-summary ${
        isReachableByDeparture ? "planning-summary--success" : "planning-summary--warning"
      }`}
    >
      {planningSummary}
    </p>
  ) : null;

  const chart = hasDepartureConstraint && socTimeline ? (
    <SocTimelineChart
      timeline={socTimeline}
      nowMs={nowMs}
      usableCapacity={usableCapacity}
      consumption={consumption}
    />
  ) : null;

  const slowPhaseNote = slowPhaseHours > 0 ? (
    <p className="planning-note" data-testid="slow-phase-note">
      The last 1% charges slowly and takes about {formatDuration(slowPhaseHours, true)}.
    </p>
  ) : null;

  const summaryHeader = summary !== null || chart !== null || slowPhaseNote !== null ? (
    <>
      {summary}
      {chart}
      {slowPhaseNote}
    </>
  ) : undefined;

  return (
    <TileGrid title="Planning Results" testId="planning-results" header={summaryHeader}>
      <Tile
        label="Time to target"
        value={formatDuration(timeToTargetHours, isTargetReachable)}
        placeholder={!isTargetReachable}
      />
      {showsStartCharging ? (
        <Tile label="Start charging" value={startChargingLabel ?? "—"} />
      ) : (
        <Tile
          label="Ready at"
          value={readyAtLabel ?? "—"}
          placeholder={readyAtLabel === null}
        />
      )}
      <Tile label="Battery energy" value={formatEnergy(batteryEnergyToTargetKwh)} />
      <Tile label="Wall energy" value={formatEnergy(wallEnergyToTargetKwh)} />
      <Tile
        label="Range at target"
        value={formatRange(rangeAtTargetKm)}
        placeholder={rangeAtTargetKm === null}
      />
      <Tile
        label="Range added"
        value={formatRange(rangeAddedKm)}
        placeholder={rangeAddedKm === null}
      />
      {hasDepartureConstraint && (
        <>
          <Tile
            label="Ready by departure"
            value={isReachableByDeparture ? "Yes" : "No"}
            valueClassName={`planning-status ${
              isReachableByDeparture ? "planning-status--success" : "planning-status--warning"
            }`}
          />
          <Tile
            label="SoC at departure"
            value={formatPercentage(socAtDeparturePercent)}
          />
          <Tile
            label="Shortfall"
            value={formatPercentage(socShortfallPercent)}
          />
        </>
      )}
    </TileGrid>
  );
};

export default PlanningResults;
