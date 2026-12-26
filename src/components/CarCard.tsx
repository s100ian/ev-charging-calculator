import React from "react";
import { useLanguage } from "../context/LanguageContext";
import { useChargingResults } from "../hooks/useChargingResults";
import { type Car, getCarName } from "../utils/cars";
import type { DayNightTariff } from "../utils/tariff";
import CarInfo from "./CarInfo";

interface CarCardProps {
  car: Car;
  updateCar: (id: number, changes: Partial<Omit<Car, "id">>) => void;
  onEdit: () => void;
  chargingPowerKw: number;
  currencySymbol: string;
  dayNight: DayNightTariff;
  pricePerKwh: string;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
}

/** The Car Information of one car, with its own range and cost. */
const CarCard: React.FC<CarCardProps> = ({
  car,
  updateCar,
  onEdit,
  chargingPowerKw,
  currencySymbol,
  dayNight,
  pricePerKwh,
  isExpanded,
  setIsExpanded,
}) => {
  const { t } = useLanguage();
  const { costPer100Km, displayCurrencySymbol, nightCostPer100Km, tariffProblem, totalRange } =
    useChargingResults({ ...car, chargingPowerKw, currencySymbol, dayNight, pricePerKwh });

  return (
    <CarInfo
      carId={car.id}
      name={getCarName(car, t)}
      onEdit={onEdit}
      usableCapacity={car.usableCapacity}
      setUsableCapacity={(usableCapacity) => updateCar(car.id, { usableCapacity })}
      consumption={car.consumption}
      setConsumption={(consumption) => updateCar(car.id, { consumption })}
      totalRange={totalRange}
      costPer100Km={costPer100Km}
      nightCostPer100Km={nightCostPer100Km}
      tariffProblem={tariffProblem}
      currencySymbol={displayCurrencySymbol}
      isExpanded={isExpanded}
      setIsExpanded={setIsExpanded}
    />
  );
};

export default CarCard;
