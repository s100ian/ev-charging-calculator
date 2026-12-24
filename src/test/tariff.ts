import type { DayNightTariff } from "../utils/tariff";

export const singlePrice: DayNightTariff = {
  isEnabled: false,
  nightPricePerKwh: "",
  nightStart: "22:00",
  nightEnd: "06:00",
};

export const dayAndNight: DayNightTariff = {
  ...singlePrice,
  isEnabled: true,
  nightPricePerKwh: "0.09",
};
