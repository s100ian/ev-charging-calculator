import type { Messages } from "../i18n/en";
import { messages } from "../i18n/language";

export interface Car {
  /** Unique. Also the number in the default name, so it stays when other cars are deleted. */
  id: number;
  /** Empty until the user names the car; see getCarName. */
  name: string;
  /** kWh */
  usableCapacity: number;
  /** kWh/100km */
  consumption: number;
  /** % */
  currentSoC: number;
  /** %, as the user chose it, even while the current SoC is higher. */
  targetSoC: number;
}

export const MAX_CARS = 10;
export const MAX_CAR_NAME_LENGTH = 24;

export const DEFAULT_CAR: Car = {
  id: 1,
  name: "",
  usableCapacity: 72,
  consumption: 18,
  currentSoC: 50,
  targetSoC: 80,
};

export const getCarName = (car: Pick<Car, "id" | "name">, t: Messages): string =>
  car.name || t.defaultCarName(car.id);

export const normalizeCarName = (name: string): string =>
  name.normalize("NFC").replace(/\s+/g, " ").trim();

/** Every name the car can be shown under: a default name changes with the language. */
const getShownNames = ({ id, name }: Pick<Car, "id" | "name">): string[] => {
  const normalizedName = normalizeCarName(name);
  const names = normalizedName
    ? [normalizedName]
    : Object.values(messages).map((t) => t.defaultCarName(id));

  return names.map((shownName) => shownName.toLocaleLowerCase());
};

/** Whether another car already has the name, whatever the letter case. */
export const isCarNameTaken = (cars: Car[], car: Pick<Car, "id" | "name">): boolean => {
  const names = getShownNames(car);

  return cars.some(
    (other) => other.id !== car.id && getShownNames(other).some((name) => names.includes(name))
  );
};

/** A car with the default values and the lowest number that gives it a name of its own. */
export const createCar = (cars: Car[]): Car => {
  let id = 1;

  while (cars.some((car) => car.id === id) || isCarNameTaken(cars, { id, name: "" })) {
    id += 1;
  }

  return { ...DEFAULT_CAR, id };
};
