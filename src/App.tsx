import { useEffect, useState } from "react";
import ChargePlanning from "./components/ChargePlanning";
import "./App.css";
import CarInfo from "./components/CarInfo";
import ChargingDetails from "./components/ChargingDetails";
import ResultsDisplay from "./components/ResultsDisplay";
import LanguageSwitcher from "./components/LanguageSwitcher";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { useChargePlan } from "./hooks/useChargePlan";
import { useChargingResults } from "./hooks/useChargingResults";
import PwaBanner from "./components/PwaBanner";
import {
  getInitialCurrencySymbol,
} from "./utils/currency";
import { addRecentDepartureTime, normalizeDepartureTime } from "./utils/departure";
import {
  getInitialBooleanState,
  getInitialChargingPowerKw,
  getInitialDayNightTariff,
  getInitialPricePerKwh,
  getInitialRecentDepartureTimes,
  getInitialState,
  getInitialTextState,
  persistCalculatorState,
} from "./utils/storage";

function AppContent() {
  const { t } = useLanguage();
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
    normalizeDepartureTime(getInitialTextState("departureTime", ""))
  );
  const [recentDepartureTimes, setRecentDepartureTimes] = useState(() =>
    addRecentDepartureTime(getInitialRecentDepartureTimes(), departureTime)
  );
  const [pricePerKwh, setPricePerKwh] = useState(getInitialPricePerKwh);
  const [dayNight, setDayNight] = useState(getInitialDayNightTariff);
  const [currencySymbol, setCurrencySymbol] = useState(() =>
    getInitialCurrencySymbol()
  );
  const handleDepartureTimeChange = (value: string) => {
    setDepartureTime(value);
    setRecentDepartureTimes((recentTimes) => addRecentDepartureTime(recentTimes, value));
  };

  const {
    chargePlan,
    costBreakdown,
    costProblem,
    hasDepartureTime,
    nowMs,
    planningSummary,
    rangeAddedKm,
    rangeAtTargetKm,
    readyAtDay,
    readyAtLabel,
    slowPhaseHours,
    socTimeline,
    startChargingDay,
    startChargingLabel,
    targetCost,
  } =
    useChargePlan({
      chargingPowerKw,
      consumption,
      currentSoC,
      dayNight,
      departureTime,
      pricePerKwh,
      targetSoC,
      usableCapacity,
    });

  const {
    chargingSpeedKm,
    chargingSpeedPercent,
    costPer100Km,
    currentRange,
    displayCurrencySymbol,
    nightCostPer100Km,
    tariffProblem,
    totalRange,
  } = useChargingResults({
    chargingPowerKw,
    consumption,
    currencySymbol,
    currentSoC,
    dayNight,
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
      dayNight,
      departureTime,
      isCarInfoExpanded,
      isChargingDetailsExpanded,
      pricePerKwh,
      recentDepartureTimes,
      targetSoC,
      usableCapacity,
    });
  }, [
    usableCapacity,
    consumption,
    chargingPowerKw,
    currentSoC,
    pricePerKwh,
    dayNight,
    currencySymbol,
    targetSoC,
    departureTime,
    recentDepartureTimes,
    isCarInfoExpanded,
    isChargingDetailsExpanded,
  ]);

  return (
    <div className="calculator-container">
      {" "}
      {/* Wrap components in container */}
      <div className="header-container">
        <h1 style={{ marginBottom: 0 }}>
          {t.appTitle}
        </h1>
        <LanguageSwitcher />
      </div>
      <CarInfo
        usableCapacity={usableCapacity}
        setUsableCapacity={setUsableCapacity}
        consumption={consumption}
        setConsumption={setConsumption}
        totalRange={totalRange}
        costPer100Km={costPer100Km}
        nightCostPer100Km={nightCostPer100Km}
        tariffProblem={tariffProblem}
        currencySymbol={displayCurrencySymbol}
        isExpanded={isCarInfoExpanded}
        setIsExpanded={setIsCarInfoExpanded}
      />
      <ChargingDetails
        chargingPowerKw={chargingPowerKw}
        setChargingPowerKw={setChargingPowerKw}
        pricePerKwh={pricePerKwh}
        setPricePerKwh={setPricePerKwh}
        dayNight={dayNight}
        setDayNight={setDayNight}
        tariffProblem={tariffProblem}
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
        setDepartureTime={handleDepartureTimeChange}
        recentDepartureTimes={recentDepartureTimes}
        nowMs={nowMs}
        timeToTargetHours={chargePlan.timeToTargetHours}
      />
      <ResultsDisplay
        currentSoC={currentSoC}
        currentRange={currentRange}
        chargingSpeedPercent={chargingSpeedPercent}
        chargingSpeedKm={chargingSpeedKm}
        energyToTargetKwh={chargePlan.batteryEnergyToTargetKwh}
        targetCost={targetCost}
        costProblem={costProblem}
        costBreakdown={costBreakdown}
        nightHours={dayNight.isEnabled ? dayNight : null}
        currencySymbol={displayCurrencySymbol}
        timeToTargetHours={chargePlan.timeToTargetHours}
        slowPhaseHours={slowPhaseHours}
        startChargingDay={startChargingDay}
        startChargingLabel={startChargingLabel}
        readyAtDay={readyAtDay}
        readyAtLabel={readyAtLabel}
        rangeAtTargetKm={rangeAtTargetKm}
        rangeAddedKm={rangeAddedKm}
        planningSummary={planningSummary}
        socTimeline={socTimeline}
        hasDepartureTime={hasDepartureTime}
        nowMs={nowMs}
        usableCapacity={usableCapacity}
        consumption={consumption}
      />
      <PwaBanner />
      <footer className="app-version">v{__APP_VERSION__}</footer>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
