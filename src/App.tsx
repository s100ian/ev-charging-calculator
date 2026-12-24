import { useEffect, useState } from "react";
import ChargePlanning from "./components/ChargePlanning";
import CostResults from "./components/CostResults";
import "./App.css";
import CarInfo from "./components/CarInfo";
import ChargingDetails from "./components/ChargingDetails";
import PlanningResults from "./components/PlanningResults";
import ResultsDisplay from "./components/ResultsDisplay";
import { ThemeProvider } from "./context/ThemeContext";
import { useChargePlan } from "./hooks/useChargePlan";
import { useChargingResults } from "./hooks/useChargingResults";
import PwaBanner from "./components/PwaBanner";
import {
  getInitialCurrencySymbol,
} from "./utils/currency";
import {
  getInitialBooleanState,
  getInitialChargingPowerKw,
  getInitialState,
  getInitialTextState,
  persistCalculatorState,
} from "./utils/storage";

function AppContent() {
  // Car Info State - Initialize from localStorage or use defaults
  const [usableCapacity, setUsableCapacity] = useState(() =>
    getInitialState("usableCapacity", 72)
  ); // kWh
  const [consumption, setConsumption] = useState(() =>
    getInitialState("consumption", 18)
  ); // kWh/100km
  const [isCarInfoExpanded, setIsCarInfoExpanded] = useState(() =>
    getInitialBooleanState("carInfoExpanded", true)
  );
  const [currentSoC, setCurrentSoC] = useState(() =>
    getInitialState("currentSoC", 50)
  ); // %

  // Charging Details State - Initialize from localStorage or use defaults
  const [chargingPowerKw, setChargingPowerKw] = useState(() =>
    getInitialChargingPowerKw(2.3)
  );
  const [isChargingDetailsExpanded, setIsChargingDetailsExpanded] = useState(() =>
    getInitialBooleanState("chargingDetailsExpanded", true)
  );
  const [targetSoC, setTargetSoC] = useState(() =>
    Math.min(100, Math.max(0, getInitialState("targetSoC", 80)))
  );
  const [departureTime, setDepartureTime] = useState(() =>
    getInitialTextState("departureTime", "")
  );
  const [pricePerKwh, setPricePerKwh] = useState(() =>
    getInitialTextState("pricePerKwh", "")
  );
  const [currencySymbol, setCurrencySymbol] = useState(() =>
    getInitialCurrencySymbol()
  );
  const {
    chargePlan,
    nowMs,
    planningSummary,
    rangeAddedKm,
    rangeAtTargetKm,
    readyAtLabel,
    slowPhaseHours,
    socTimeline,
    startChargingLabel,
    targetCost,
  } =
    useChargePlan({
      chargingPowerKw,
      consumption,
      currentSoC,
      departureTime,
      pricePerKwh,
      targetSoC,
      usableCapacity,
    });

  const {
    chargingPower,
    chargingSpeedKm,
    chargingSpeedPercent,
    costPer100Km,
    currentRange,
    displayCurrencySymbol,
    totalRange,
  } = useChargingResults({
    chargingPowerKw,
    consumption,
    currencySymbol,
    currentSoC,
    pricePerKwh,
    usableCapacity,
  });

  // Persist inputs to localStorage
  useEffect(() => {
    persistCalculatorState({
      chargingPowerKw,
      consumption,
      currencySymbol,
      currentSoC,
      departureTime,
      isCarInfoExpanded,
      isChargingDetailsExpanded,
      pricePerKwh,
      targetSoC,
      usableCapacity,
    });
  }, [
    usableCapacity,
    consumption,
    chargingPowerKw,
    currentSoC,
    pricePerKwh,
    currencySymbol,
    targetSoC,
    departureTime,
    isCarInfoExpanded,
    isChargingDetailsExpanded,
  ]);

  return (
    <div className="calculator-container">
      {" "}
      {/* Wrap components in container */}
      <div className="header-container">
        <h1 style={{ marginBottom: 0 }}>
          EV Charging Calculator
        </h1>
      </div>
      <CarInfo
        usableCapacity={usableCapacity}
        setUsableCapacity={setUsableCapacity}
        consumption={consumption}
        setConsumption={setConsumption}
        isExpanded={isCarInfoExpanded}
        setIsExpanded={setIsCarInfoExpanded}
      />
      <ChargingDetails
        chargingPowerKw={chargingPowerKw}
        setChargingPowerKw={setChargingPowerKw}
        pricePerKwh={pricePerKwh}
        setPricePerKwh={setPricePerKwh}
        currencySymbol={currencySymbol}
        setCurrencySymbol={setCurrencySymbol}
        isExpanded={isChargingDetailsExpanded}
        setIsExpanded={setIsChargingDetailsExpanded}
      />
      <ChargePlanning
        currentSoC={currentSoC}
        setCurrentSoC={setCurrentSoC}
        targetSoC={chargePlan.targetSoC}
        setTargetSoC={setTargetSoC}
        departureTime={departureTime}
        setDepartureTime={setDepartureTime}
      />
      <ResultsDisplay
        currentSoC={currentSoC}
        currentRange={currentRange}
        chargingPower={chargingPower}
        chargingSpeedPercent={chargingSpeedPercent}
        chargingSpeedKm={chargingSpeedKm}
        totalRange={totalRange} // Pass totalRange prop
      />
      <PlanningResults
        batteryEnergyToTargetKwh={chargePlan.batteryEnergyToTargetKwh}
        wallEnergyToTargetKwh={chargePlan.wallEnergyToTargetKwh}
        timeToTargetHours={chargePlan.timeToTargetHours}
        slowPhaseHours={slowPhaseHours}
        readyAtLabel={readyAtLabel}
        rangeAtTargetKm={rangeAtTargetKm}
        rangeAddedKm={rangeAddedKm}
        planningSummary={planningSummary}
        isTargetReachable={chargePlan.isTargetReachable}
        departureTime={departureTime}
        isReachableByDeparture={chargePlan.isReachableByDeparture}
        socAtDeparturePercent={chargePlan.socAtDeparturePercent}
        socShortfallPercent={chargePlan.socShortfallPercent}
        socTimeline={socTimeline}
        startChargingLabel={startChargingLabel}
        nowMs={nowMs}
        usableCapacity={usableCapacity}
        consumption={consumption}
      />
      <CostResults
        currencySymbol={displayCurrencySymbol}
        targetCost={targetCost}
        costPer100Km={costPer100Km}
      />
      <PwaBanner />
      <footer className="app-version">v{__APP_VERSION__}</footer>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
