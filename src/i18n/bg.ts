import type { Day } from "../utils/time";
import type { Messages } from "./en";

// Intl gives "27.12" for a short Bulgarian date, so the months are listed here
const months = ["ян", "фев", "март", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"];

const formatDate = (timestampMs: number): string => {
  const date = new Date(timestampMs);

  return `${date.getDate()} ${months[date.getMonth()]}`;
};

const formatMoment = (day: Day, time: string): string => {
  if (day === "today") return `в ${time}`;
  if (day === "tomorrow") return `утре в ${time}`;

  return `на ${formatDate(day)} в ${time}`;
};

const formatDayMoment = (day: Day, time: string): string =>
  day === "today" ? `днес ${formatMoment(day, time)}` : formatMoment(day, time);

const decimal = (value: string): string => value.replace(".", ",");

/** Keeps a value and its unit on one line. */
const NBSP = "\u00a0";

export const bg: Messages = {
  number: (value, digits) => decimal(value.toFixed(digits)),
  decimal,
  money: (value, currencySymbol) => `${decimal(value)}${NBSP}${currencySymbol}`,
  duration: (hours, minutes) => {
    if (hours === 0) return `${minutes}${NBSP}мин`;

    return minutes === 0
      ? `${hours}${NBSP}ч`
      : `${hours}${NBSP}ч ${minutes}${NBSP}мин`;
  },
  date: formatDate,
  dayLabel: (day) => {
    if (day === "today") return null;

    return day === "tomorrow" ? "Утре" : formatDate(day);
  },

  appTitle: "Калкулатор за зареждане",
  version: (version) => `Версия ${version}`,

  cars: "Автомобили",
  defaultCarName: (number) => `Автомобил ${number}`,
  carPosition: (name, position, count) => `${name}, ${position} от ${count}`,
  previousCar: "Предишен автомобил",
  nextCar: "Следващ автомобил",
  addCar: "Добави автомобил",
  carLimit: (count) =>
    `Достигнахте максимума от ${count} автомобила. Изтрийте един, за да добавите друг.`,
  carLimitReached: "Достигнат е максимумът автомобили",
  editCar: "Редактиране на автомобила",
  editCarNamed: (name) => `Редактирай ${name}`,
  carName: "Име",
  carNameTaken: (name) => `Името „${name}“ вече се използва.`,
  deleteCar: "Изтрий автомобила",
  deleteCarQuestion: (name) => `Изтриване на „${name}“?`,
  deleteCarWarning:
    "Името, капацитетът на батерията, разходът, текущият и целевият заряд на автомобила ще бъдат изтрити от това устройство. Действието не може да бъде отменено.",
  delete: "Изтрий",

  carInformation: "Данни за автомобила",
  battery: "Батерия",
  consumption: "Разход",
  usableCapacityLabel: "Използваем капацитет (kWh)",
  consumptionLabel: "Разход (kWh/100 km)",
  consumptionValue: (value) => `${value} kWh/100 km`,
  totalRange: "Обхват при 100%",
  costPer100Km: "Цена за 100 km",
  dayPrice: (price) => `${price} дневна`,
  nightPrice: (price) => `${price} нощна`,

  chargingDetails: "Зареждане",
  power: "Мощност",
  chargingPower: "Мощност",
  chargingCurrent: "Сила на тока",
  chargingPowerUnit: "Мерна единица за мощността",
  chargingPowerQuickSet: "Бърз избор на мощност",
  chargingCurrentQuickSet: "Бърз избор на сила на тока",
  tariff: "Тарифа",
  dayNightSummary: (day, night) => `Дневна ${day} · Нощна ${night}`,
  chargingCost: "Цена на зареждането",
  electricityTariff: "Тарифа за ток",
  singlePrice: "Единна цена",
  dayAndNight: "Дневна и нощна",
  fixedTariffLabel: (currencySymbol) => `Цена (${currencySymbol}/kWh)`,
  priceLabel: (currencySymbol) => `Цена (${currencySymbol}/kWh)`,
  pricePerKwh: "цена за kWh",
  currencySymbol: "Валута",
  day: "Дневна",
  night: "Нощна",
  costProblems: {
    noTariff: "Няма цена",
    noDayPrice: "Няма дневна цена",
    noNightPrice: "Няма нощна цена",
    noPower: "Няма мощност",
  },
  missingPriceHints: {
    noTariff: "Въведете и двете цени, за да видите колко ще струва.",
    noDayPrice: "Въведете дневната цена, за да видите колко ще струва.",
    noNightPrice: "Въведете нощната цена, за да видите колко ще струва.",
  },
  nightHours: "Часове на нощната тарифа",
  from: "От",
  to: "До",
  nightStarts: "Начало на нощната тарифа",
  nightEnds: "Край на нощната тарифа",
  nightLength: (length) => `Нощната тарифа трае ${length}, през останалото време е дневна.`,
  nightLengthUntil: (length, time) => `Нощната тарифа трае ${length}, до ${time}.`,
  nightLengthFrom: (length, time) => `Нощната тарифа трае ${length}, от ${time}.`,
  nightIsEmpty: "Началото и краят не могат да съвпадат.",

  chargePlanning: "План за зареждане",
  currentSoC: "Текущ заряд (%)",
  targetSoC: "Целеви заряд (%)",
  targetPresets: "Бърз избор на целеви заряд",
  planningHelp:
    "Вижте колко време е нужно до целевия заряд и дали колата ще е готова преди тръгване.",
  departureTime: "Час на тръгване",
  noDepartureTime: "Без час на тръгване",
  otherTime: "Друг",
  hour: "Час",
  minutes: "Минути",
  cancel: "Отказ",
  done: "Готово",
  readyIfStartedNow: (day, time) =>
    `Зареждането започва сега, колата ще е готова ${formatDayMoment(day, time)}.`,
  youLeave: (day, time) => `Тръгвате ${formatDayMoment(day, time)}.`,
  tooEarly: (target, day, time) =>
    `Твърде рано за ${target}. Най-ранният възможен час е ${formatDayMoment(day, time)}.`,
  tooLong: (target) =>
    `Твърде рано за ${target}. Зареждането няма да приключи в следващите 24 часа.`,

  results: "Резултати",
  planNoPower: "Задайте мощност над 0, за да видите кога колата ще е готова.",
  planAlreadyThere: (target) => `Батерията вече е на ${target}, няма нужда от зареждане.`,
  planShort: (soc, shortfall) =>
    `При тръгване ще имате около ${soc}, с ${shortfall} под целта.`,
  planStartsNow: (target, readyDay, readyTime) =>
    `Зареждането започва сега и достига ${target} ${formatMoment(readyDay, readyTime)}.`,
  planStartsLater: (startDay, startTime, target, readyDay, readyTime) =>
    `Зареждането започва ${formatMoment(startDay, startTime)} и достига ${target} ${formatMoment(
      readyDay,
      readyTime
    )}.`,
  slowPhase: (duration) => `Последният 1% се зарежда бавно и отнема около ${duration}.`,
  now: "Сега",
  startCharging: "Начало",
  readyAt: "Готовност",
  timeToTarget: "Време до целта",
  chargingSpeed: "Скорост",
  currentRange: "Текущ обхват",
  rangeAtTarget: "Целеви обхват",
  energyNeeded: "Нужна енергия",
  costToTarget: "Цена до целта",
  averagePrice: (price) => `ср. ${price}/kWh`,
  costByTariff: "Цена по тарифи",
  energy: "Енергия",
  cost: "Цена",
  total: "Общо",
  nightNotUsed: "Това зареждане не ползва нощната цена.",

  timeline: "Заряд във времето",
  timelineStartsNow: "започва сега",
  timelineUntil: (time) => `до ${time}`,
  timelineAria:
    "Заряд във времето. Използвайте стрелките, за да чуете заряда и обхвата във времето.",
  timelineHint:
    "Докоснете графиката или плъзнете по нея, за да видите заряда и обхвата по всяко време.",
  timelineTarget: (target) => `Цел ${target}`,
  timelineWaiting: "Изчакване",
  timelineStart: (time) => `Начало ${time}`,
  timelineDepart: (time) => `Тръгване ${time}`,
  timelineReady: (time) => `Готово ${time}`,
  timelineNight: "Нощна",
  timelineNightHours: (start, end) => `Нощна ${start}–${end}`,
  timelineNightWidths: { short: 42, long: 114 },
  timelineRange: (km) => `${km} km обхват`,

  updateTitle: "Налична е нова версия",
  updateMessage: "Новата версия на калкулатора е готова за инсталиране.",
  refresh: "Обнови",
  later: "По-късно",
  installTitle: "Инсталирайте калкулатора",
  installMessage:
    "Добавете го на началния екран за бърз достъп, работа без интернет и режим на цял екран.",
  install: "Инсталирай",
  notNow: "Не сега",
  offlineTitle: "Готово за работа без интернет",
  offlineMessage: "Приложението вече се отваря и без интернет.",
  gotIt: "Разбрах",
};
