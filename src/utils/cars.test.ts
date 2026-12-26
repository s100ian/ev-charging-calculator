import { describe, expect, it } from "vitest";
import { bg } from "../i18n/bg";
import { en } from "../i18n/en";
import { type Car, createCar, DEFAULT_CAR, getCarName, isCarNameTaken } from "./cars";

const car = (id: number, name = ""): Car => ({ ...DEFAULT_CAR, id, name });

describe("getCarName", () => {
  it("is the chosen name, or else the number in the language", () => {
    expect(getCarName(car(2, "Van"), en)).toBe("Van");
    expect(getCarName(car(2), en)).toBe("Car 2");
    expect(getCarName(car(2), bg)).toBe("Автомобил 2");
  });
});

describe("isCarNameTaken", () => {
  const cars = [car(1, "Family Car"), car(2), car(3, "Бус")];

  it.each(["Family Car", "family car", "  FAMILY   car ", "бус", "Car 2", "car 2", "Автомобил 2"])(
    "%j is taken for a new car",
    (name) => {
      expect(isCarNameTaken(cars, car(4, name))).toBe(true);
    }
  );

  it.each(["Van", "Family", "Car 4", ""])("%j is free for a new car", (name) => {
    expect(isCarNameTaken(cars, car(4, name))).toBe(false);
  });

  it("lets a car keep its own name", () => {
    expect(isCarNameTaken(cars, car(1, "family car"))).toBe(false);
    expect(isCarNameTaken(cars, car(2, "Car 2"))).toBe(false);
  });

  it("treats a blank name as the default one, which another car can have", () => {
    expect(isCarNameTaken([car(1), car(2, "car 1")], car(1, "  "))).toBe(true);
  });
});

describe("createCar", () => {
  it("takes the lowest free number", () => {
    expect(createCar([car(1), car(2)])).toEqual(car(3));
    expect(createCar([car(1), car(3)]).id).toBe(2);
  });

  it("skips a number whose default name another car has, in any language", () => {
    expect(createCar([car(1), car(4, "Car 2"), car(5, "автомобил 3")]).id).toBe(6);
  });
});
