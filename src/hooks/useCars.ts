import { useState } from "react";
import { type Car, createCar, MAX_CARS } from "../utils/cars";
import { getInitialCars, getInitialSelectedCarId } from "../utils/storage";

/** The saved cars, and which card is in view: one of them, or the one that adds a car. */
export const useCars = () => {
  const [cars, setCars] = useState(getInitialCars);
  const [selectedCarId, setSelectedCarId] = useState(() => getInitialSelectedCarId(cars));
  const [isAddCardShown, setIsAddCardShown] = useState(false);
  const selectedIndex = cars.findIndex((car) => car.id === selectedCarId);

  /** The card after the last car is the one that adds a car; it leaves the car selected. */
  const showCard = (index: number) => {
    setIsAddCardShown(index >= cars.length);
    if (index < cars.length) setSelectedCarId(cars[index].id);
  };

  const updateCar = (id: number, changes: Partial<Omit<Car, "id">>) => {
    setCars((previous) => previous.map((car) => (car.id === id ? { ...car, ...changes } : car)));
  };

  const addCar = () => {
    if (cars.length >= MAX_CARS) return;

    const car = createCar(cars);
    setCars([...cars, car]);
    setSelectedCarId(car.id);
    setIsAddCardShown(false);
  };

  /** Selects the car that takes the place of the deleted one. The last car stays. */
  const deleteCar = (id: number) => {
    if (cars.length < 2) return;

    const index = cars.findIndex((car) => car.id === id);
    const remainingCars = cars.filter((car) => car.id !== id);
    setCars(remainingCars);
    setSelectedCarId(remainingCars[Math.min(index, remainingCars.length - 1)].id);
  };

  return {
    addCar,
    cars,
    deleteCar,
    isAddCardShown,
    selectedCar: cars[selectedIndex],
    shownIndex: isAddCardShown ? cars.length : selectedIndex,
    showCard,
    updateCar,
  };
};
