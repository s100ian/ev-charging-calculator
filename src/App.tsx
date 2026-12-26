import { useEffect, useState } from "react";
import AppTitle from "./components/AppTitle";
import ChargePlanning from "./components/ChargePlanning";
import "./App.css";
import CarCard from "./components/CarCard";
import CarCarousel from "./components/CarCarousel";
import ChargingDetails from "./components/ChargingDetails";
import ResultsDisplay from "./components/ResultsDisplay";
import LanguageSwitcher from "./components/LanguageSwitcher";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { useCars } from "./hooks/useCars";
import { useChargePlan } from "./hooks/useChargePlan";
import { useChargingResults } from "./hooks/useChargingResults";
import PwaBanner from "./components/PwaBanner";
import { getCarName } from "./utils/cars";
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
  getInitialTextState,
  persistCalculatorState,
} from "./utils/storage";

function AppContent() {
  const { t } = useLanguage();
  const { addCar, cars, deleteCar, isAddCardShown, selectedCar, shownIndex, showCard, updateCar } =
    useCars();
  const { consumption, currentSoC, targetSoC, usableCapacity } = selectedCar;
  const carName = cars.length > 1 ? getCarName(selectedCar, t) : undefined;
  const [isCarInfoExpanded, setIsCarInfoExpanded] = useState(() =>
    getInitialBooleanState("carInfoExpanded", true)
  );

  // Charging Details State - Initialize from localStorage or use defaults
  const [chargingPowerKw, setChargingPowerKw] = useState(() =>
    getInitialChargingPowerKw(2.3)
  );
  const [isChargingDetailsExpanded, setIsChargingDetailsExpanded] = useState(() =>
    getInitialBooleanState("chargingDetailsExpanded", true)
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
    currentRange,
    displayCurrencySymbol,
    tariffProblem,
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
      cars,
      chargingPowerKw,
      currencySymbol,
      dayNight,
      departureTime,
      isCarInfoExpanded,
      isChargingDetailsExpanded,
      pricePerKwh,
      recentDepartureTimes,
      selectedCarId: selectedCar.id,
    });
  }, [
    cars,
    selectedCar.id,
    chargingPowerKw,
    pricePerKwh,
    dayNight,
    currencySymbol,
    departureTime,
    recentDepartureTimes,
    isCarInfoExpanded,
    isChargingDetailsExpanded,
  ]);

  return (
    <div
      className={`calculator-container${isAddCardShown ? " calculator-container--adding-car" : ""}`}
    >
      {" "}
      {/* Wrap components in container */}
      <div className="header-container">
        <AppTitle />
        <LanguageSwitcher />
      </div>
      <CarCarousel
        cars={cars}
        shownIndex={shownIndex}
        onShow={showCard}
        onAdd={addCar}
        onRename={(id, name) => updateCar(id, { name })}
        onDelete={deleteCar}
        renderCar={(car, onEdit) => (
          <CarCard
            car={car}
            updateCar={updateCar}
            onEdit={onEdit}
            chargingPowerKw={chargingPowerKw}
            currencySymbol={currencySymbol}
            dayNight={dayNight}
            pricePerKwh={pricePerKwh}
            isExpanded={isCarInfoExpanded}
            setIsExpanded={setIsCarInfoExpanded}
          />
        )}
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
        carName={carName}
        currentSoC={currentSoC}
        setCurrentSoC={(value) => updateCar(selectedCar.id, { currentSoC: value })}
        targetSoC={chargePlan.targetSoC}
        setTargetSoC={(value) => updateCar(selectedCar.id, { targetSoC: value })}
        departureTime={departureTime}
        setDepartureTime={handleDepartureTimeChange}
        recentDepartureTimes={recentDepartureTimes}
        nowMs={nowMs}
        timeToTargetHours={chargePlan.timeToTargetHours}
      />
      <ResultsDisplay
        carName={carName}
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
