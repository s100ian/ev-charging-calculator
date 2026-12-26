import type { Day } from "../utils/time";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];

const formatDate = (timestampMs: number): string => {
  const date = new Date(timestampMs);

  return `${date.getDate()} ${months[date.getMonth()]}`;
};

const formatMoment = (day: Day, time: string): string => {
  if (day === "today") return `at ${time}`;
  if (day === "tomorrow") return `tomorrow at ${time}`;

  return `on ${formatDate(day)} at ${time}`;
};

const formatDayMoment = (day: Day, time: string): string =>
  day === "today" ? `today ${formatMoment(day, time)}` : formatMoment(day, time);

/** Every text of the app. The other languages must have the same keys. */
export const en = {
  // Formats
  number: (value: number, digits: number): string => value.toFixed(digits),
  /** A number kept as text, such as a price the user typed. */
  decimal: (value: string): string => value,
  money: (value: string, currencySymbol: string): string => `${currencySymbol}${value}`,
  duration: (hours: number, minutes: number): string => {
    if (hours === 0) return `${minutes}m`;

    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  },
  date: formatDate,
  /** Null when it is still today. */
  dayLabel: (day: Day): string | null => {
    if (day === "today") return null;

    return day === "tomorrow" ? "Tomorrow" : formatDate(day);
  },

  // Page
  appTitle: "EV Charging Calculator",
  version: (version: string) => `Version ${version}`,

  // Cars
  cars: "Cars",
  defaultCarName: (number: number) => `Car ${number}`,
  carPosition: (name: string, position: number, count: number) =>
    `${name}, ${position} of ${count}`,
  previousCar: "Previous car",
  nextCar: "Next car",
  addCar: "Add a car",
  carLimit: (count: number) =>
    `You've reached the limit of ${count} cars. Delete one to add another.`,
  carLimitReached: "Car limit reached",
  editCar: "Edit car",
  editCarNamed: (name: string) => `Edit ${name}`,
  carName: "Name",
  carNameTaken: (name: string) => `“${name}” is already in use.`,
  deleteCar: "Delete car",
  deleteCarQuestion: (name: string) => `Delete “${name}”?`,
  deleteCarWarning:
    "Its name, battery capacity, consumption, and current and target SoC will be deleted from this device. This cannot be undone.",
  delete: "Delete",

  // Car information
  carInformation: "Car Information",
  battery: "Battery",
  consumption: "Consumption",
  usableCapacityLabel: "Usable battery capacity (kWh)",
  consumptionLabel: "Consumption (kWh/100km)",
  consumptionValue: (value: number) => `${value} kWh/100km`,
  totalRange: "Total range",
  costPer100Km: "Cost per 100 km",
  dayPrice: (price: string) => `${price} day`,
  nightPrice: (price: string) => `${price} night`,

  // Charging details
  chargingDetails: "Charging Details",
  power: "Power",
  chargingPower: "Charging power",
  chargingCurrent: "Charging current",
  chargingPowerUnit: "Charging power unit",
  chargingPowerQuickSet: "Charging power quick set",
  chargingCurrentQuickSet: "Charging current quick set",
  tariff: "Tariff",
  dayNightSummary: (day: string, night: string) => `Day ${day} · Night ${night}`,
  chargingCost: "Charging Cost",
  electricityTariff: "Electricity tariff",
  singlePrice: "Single price",
  dayAndNight: "Day and night",
  fixedTariffLabel: (currencySymbol: string) => `Fixed tariff (${currencySymbol}/kWh)`,
  priceLabel: (currencySymbol: string) => `Price (${currencySymbol}/kWh)`,
  pricePerKwh: "price per kWh",
  currencySymbol: "Currency symbol",
  day: "Day",
  night: "Night",
  costProblems: {
    noTariff: "No tariff set",
    noDayPrice: "No day price",
    noNightPrice: "No night price",
    noPower: "No charging power",
  },
  missingPriceHints: {
    noTariff: "Add both prices to see the cost.",
    noDayPrice: "Add the day price to see the cost.",
    noNightPrice: "Add the night price to see the cost.",
  },
  nightHours: "Night hours",
  from: "From",
  to: "To",
  nightStarts: "Night starts",
  nightEnds: "Night ends",
  nightLength: (length: string) => `Night lasts ${length}, the rest is day.`,
  nightLengthUntil: (length: string, time: string) => `Night lasts ${length}, until ${time}.`,
  nightLengthFrom: (length: string, time: string) => `Night lasts ${length}, from ${time}.`,
  nightIsEmpty: "Night would start and end at the same time.",

  // Charge planning
  chargePlanning: "Charge Planning",
  currentSoC: "Current SoC (%)",
  targetSoC: "Target SoC (%)",
  targetPresets: "Quick target SoC presets",
  planningHelp:
    "See how long it takes to reach your target and whether it will be ready before departure.",
  departureTime: "Departure time",
  noDepartureTime: "No departure time",
  otherTime: "Other",
  hour: "Hour",
  minutes: "Minutes",
  cancel: "Cancel",
  done: "Done",
  readyIfStartedNow: (day: Day, time: string) =>
    `Charging starts now, ready ${formatDayMoment(day, time)}.`,
  youLeave: (day: Day, time: string) => `You leave ${formatDayMoment(day, time)}.`,
  tooEarly: (target: string, day: Day, time: string) =>
    `Too early to reach ${target}. The earliest time that works is ${formatDayMoment(day, time)}.`,
  tooLong: (target: string) =>
    `Too early to reach ${target}. Charging takes too long for any time in the next 24 hours.`,

  // Results
  results: "Results",
  planNoPower: "Set a charging power above 0 to see when the car is ready.",
  planAlreadyThere: (target: string) => `Already at ${target}, no charging needed.`,
  planShort: (soc: string, shortfall: string) =>
    `At departure, you'll reach about ${soc} and remain ${shortfall} short of your target.`,
  planStartsNow: (target: string, readyDay: Day, readyTime: string) =>
    `Charging starts now and reaches ${target} ${formatMoment(readyDay, readyTime)}.`,
  planStartsLater: (
    startDay: Day,
    startTime: string,
    target: string,
    readyDay: Day,
    readyTime: string
  ) =>
    `Charging starts ${formatMoment(startDay, startTime)} and reaches ${target} ${formatMoment(
      readyDay,
      readyTime
    )}.`,
  slowPhase: (duration: string | null) =>
    `The last 1% charges slowly and takes about ${duration}.`,
  now: "Now",
  startCharging: "Start charging",
  readyAt: "Ready at",
  timeToTarget: "Time to target",
  chargingSpeed: "Charging speed",
  currentRange: "Current range",
  rangeAtTarget: "Range at target",
  energyNeeded: "Energy needed",
  costToTarget: "Cost to target",
  averagePrice: (price: string) => `avg ${price}/kWh`,
  costByTariff: "Cost by tariff",
  energy: "Energy",
  cost: "Cost",
  total: "Total",
  nightNotUsed: "This charge does not use the night price.",

  // Timeline
  timeline: "SoC timeline",
  timelineStartsNow: "charging starts now",
  timelineUntil: (time: string) => `until ${time}`,
  timelineAria: "SoC timeline. Use arrow keys to read SoC and range over time.",
  timelineHint: "Tap or drag on the chart to see SoC and range at any time.",
  timelineTarget: (target: string) => `Target ${target}`,
  timelineWaiting: "Waiting",
  timelineStart: (time: string) => `Start ${time}`,
  timelineDepart: (time: string) => `Depart ${time}`,
  timelineReady: (time: string) => `Ready ${time}`,
  timelineNight: "Night",
  timelineNightHours: (start: string, end: string) => `Night ${start}–${end}`,
  /** Room the two labels above need on the chart, in px. */
  timelineNightWidths: { short: 36, long: 104 },
  timelineRange: (km: string) => `${km} km range`,

  // Install and update messages
  updateTitle: "Update available",
  updateMessage: "A new version of EV Charging Calculator is ready to install.",
  refresh: "Refresh",
  later: "Later",
  installTitle: "Install EV Charging Calculator",
  installMessage:
    "Add to your home screen for quick access, offline use, and a full-screen experience.",
  install: "Install",
  notNow: "Not now",
  offlineTitle: "Ready offline",
  offlineMessage: "This app can now reopen without a network connection.",
  gotIt: "Got it",
};

export type Messages = typeof en;
