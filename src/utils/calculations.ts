
const TRICKLE_SOC_THRESHOLD = 99;
const TRICKLE_POWER_KW = 1.15;

export interface TimeAndEnergyToTargetResult {
    targetSoC: number;
    batteryEnergyKwh: number;
    wallEnergyKwh: number;
    timeHours: number;
    isReachable: boolean;
}

export interface ReachableSoCForDurationResult {
    achievedSoC: number;
    batteryEnergyKwh: number;
    wallEnergyKwh: number;
    durationHours: number;
}

export interface ChargePlanInput {
    usableCapacity: number;
    currentSoC: number;
    targetSoC: number;
    chargingPowerKw: number;
    availableDurationHours?: number | null;
    chargingEfficiency?: number;
}

export interface ChargePlanResult {
    targetSoC: number;
    batteryEnergyToTargetKwh: number;
    wallEnergyToTargetKwh: number;
    timeToTargetHours: number;
    isTargetReachable: boolean;
    availableDurationHours: number | null;
    isReachableByDeparture: boolean | null;
    socAtDeparturePercent: number | null;
    batteryEnergyByDepartureKwh: number | null;
    wallEnergyByDepartureKwh: number | null;
    socShortfallPercent: number | null;
}

export function calculateTimeAndEnergyToTarget(
    usableCapacity: number,
    currentSoC: number,
    targetSoC: number,
    chargingPowerKw: number,
    chargingEfficiency: number = 1
): TimeAndEnergyToTargetResult {
    const safeCurrentSoC = clampPercentage(currentSoC);
    const safeTargetSoC = Math.max(safeCurrentSoC, clampPercentage(targetSoC));
    const normalPowerKw = getNormalChargingPowerKw(chargingPowerKw);
    const tricklePowerKw = getTrickleChargingPowerKw(normalPowerKw);
    const normalPhaseTargetSoC = Math.min(safeTargetSoC, TRICKLE_SOC_THRESHOLD);
    const tricklePhaseStartSoC = Math.max(safeCurrentSoC, TRICKLE_SOC_THRESHOLD);
    const batteryEnergyNormalKwh = calculateBatteryEnergyBetweenSoC(
        usableCapacity,
        safeCurrentSoC,
        normalPhaseTargetSoC
    );
    const batteryEnergyTrickleKwh = safeTargetSoC > TRICKLE_SOC_THRESHOLD
        ? calculateBatteryEnergyBetweenSoC(
            usableCapacity,
            tricklePhaseStartSoC,
            safeTargetSoC
        )
        : 0;
    const timeNormalHours = batteryEnergyNormalKwh === 0
        ? 0
        : normalPowerKw > 0
            ? batteryEnergyNormalKwh / normalPowerKw
            : Infinity;
    const timeTrickleHours = batteryEnergyTrickleKwh === 0
        ? 0
        : tricklePowerKw > 0
            ? batteryEnergyTrickleKwh / tricklePowerKw
            : Infinity;
    const batteryEnergyKwh = batteryEnergyNormalKwh + batteryEnergyTrickleKwh;
    const timeHours = timeNormalHours + timeTrickleHours;

    return {
        targetSoC: safeTargetSoC,
        batteryEnergyKwh,
        wallEnergyKwh: calculateWallEnergyFromBatteryEnergy(
            batteryEnergyKwh,
            chargingEfficiency
        ),
        timeHours,
        isReachable: Number.isFinite(timeHours),
    };
}

export function calculateReachableSoCForDuration(
    usableCapacity: number,
    currentSoC: number,
    chargingPowerKw: number,
    durationHours: number,
    chargingEfficiency: number = 1
): ReachableSoCForDurationResult {
    const safeCurrentSoC = clampPercentage(currentSoC);
    const safeUsableCapacity = Math.max(0, usableCapacity);
    const safeDurationHours = Math.max(0, durationHours);
    const normalPowerKw = getNormalChargingPowerKw(chargingPowerKw);
    const tricklePowerKw = getTrickleChargingPowerKw(normalPowerKw);

    if (safeDurationHours === 0 || safeUsableCapacity === 0 || normalPowerKw <= 0) {
        return {
            achievedSoC: safeCurrentSoC,
            batteryEnergyKwh: 0,
            wallEnergyKwh: 0,
            durationHours: safeDurationHours,
        };
    }

    const batteryEnergyTo99Kwh = calculateBatteryEnergyBetweenSoC(
        safeUsableCapacity,
        safeCurrentSoC,
        TRICKLE_SOC_THRESHOLD
    );
    const timeTo99Hours = batteryEnergyTo99Kwh / normalPowerKw;
    const batteryEnergyAddedKwh = safeDurationHours <= timeTo99Hours
        ? normalPowerKw * safeDurationHours
        : batteryEnergyTo99Kwh + (tricklePowerKw * (safeDurationHours - timeTo99Hours));
    const maxBatteryEnergyKwh = calculateBatteryEnergyBetweenSoC(
        safeUsableCapacity,
        safeCurrentSoC,
        100
    );
    const safeBatteryEnergyAddedKwh = Math.min(
        batteryEnergyAddedKwh,
        maxBatteryEnergyKwh
    );
    const achievedSoC = Math.min(
        100,
        safeCurrentSoC + ((safeBatteryEnergyAddedKwh / safeUsableCapacity) * 100)
    );

    return {
        achievedSoC,
        batteryEnergyKwh: safeBatteryEnergyAddedKwh,
        wallEnergyKwh: calculateWallEnergyFromBatteryEnergy(
            safeBatteryEnergyAddedKwh,
            chargingEfficiency
        ),
        durationHours: safeDurationHours,
    };
}

export function calculateChargePlan(
    input: ChargePlanInput
): ChargePlanResult {
    const chargingEfficiency = input.chargingEfficiency ?? 1;
    const targetResult = calculateTimeAndEnergyToTarget(
        input.usableCapacity,
        input.currentSoC,
        input.targetSoC,
        input.chargingPowerKw,
        chargingEfficiency
    );
    const safeAvailableDurationHours = input.availableDurationHours == null
        ? null
        : Math.max(0, input.availableDurationHours);

    if (safeAvailableDurationHours === null) {
        return {
            targetSoC: targetResult.targetSoC,
            batteryEnergyToTargetKwh: targetResult.batteryEnergyKwh,
            wallEnergyToTargetKwh: targetResult.wallEnergyKwh,
            timeToTargetHours: targetResult.timeHours,
            isTargetReachable: targetResult.isReachable,
            availableDurationHours: null,
            isReachableByDeparture: null,
            socAtDeparturePercent: null,
            batteryEnergyByDepartureKwh: null,
            wallEnergyByDepartureKwh: null,
            socShortfallPercent: null,
        };
    }

    if (targetResult.isReachable && safeAvailableDurationHours >= targetResult.timeHours) {
        return {
            targetSoC: targetResult.targetSoC,
            batteryEnergyToTargetKwh: targetResult.batteryEnergyKwh,
            wallEnergyToTargetKwh: targetResult.wallEnergyKwh,
            timeToTargetHours: targetResult.timeHours,
            isTargetReachable: targetResult.isReachable,
            availableDurationHours: safeAvailableDurationHours,
            isReachableByDeparture: true,
            socAtDeparturePercent: targetResult.targetSoC,
            batteryEnergyByDepartureKwh: targetResult.batteryEnergyKwh,
            wallEnergyByDepartureKwh: targetResult.wallEnergyKwh,
            socShortfallPercent: 0,
        };
    }

    const departureResult = calculateReachableSoCForDuration(
        input.usableCapacity,
        input.currentSoC,
        input.chargingPowerKw,
        safeAvailableDurationHours,
        chargingEfficiency
    );

    return {
        targetSoC: targetResult.targetSoC,
        batteryEnergyToTargetKwh: targetResult.batteryEnergyKwh,
        wallEnergyToTargetKwh: targetResult.wallEnergyKwh,
        timeToTargetHours: targetResult.timeHours,
        isTargetReachable: targetResult.isReachable,
        availableDurationHours: safeAvailableDurationHours,
        isReachableByDeparture: false,
        socAtDeparturePercent: departureResult.achievedSoC,
        batteryEnergyByDepartureKwh: departureResult.batteryEnergyKwh,
        wallEnergyByDepartureKwh: departureResult.wallEnergyKwh,
        socShortfallPercent: Math.max(
            0,
            targetResult.targetSoC - departureResult.achievedSoC
        ),
    };
}

// Power the battery actually accepts at a given SoC: full power below 99%,
// trickle power from 99%, and nothing once the battery is full.
export function calculateChargingPowerAtSoC(
    chargingPowerKw: number,
    soc: number
): number {
    const normalPowerKw = getNormalChargingPowerKw(chargingPowerKw);

    if (soc >= 100) {
        return 0;
    }

    return soc >= TRICKLE_SOC_THRESHOLD
        ? getTrickleChargingPowerKw(normalPowerKw)
        : normalPowerKw;
}

// Time spent in the trickle phase on the way to the target. Zero when the charge
// never enters that phase, or when the configured power is no faster than trickle.
export function calculateSlowPhaseHours(
    usableCapacity: number,
    currentSoC: number,
    targetSoC: number,
    chargingPowerKw: number
): number {
    if (chargingPowerKw <= TRICKLE_POWER_KW || targetSoC <= TRICKLE_SOC_THRESHOLD) {
        return 0;
    }

    return calculateTimeAndEnergyToTarget(
        usableCapacity,
        Math.max(currentSoC, TRICKLE_SOC_THRESHOLD),
        targetSoC,
        chargingPowerKw
    ).timeHours;
}

function clampPercentage(value: number): number {
    return Math.min(100, Math.max(0, value));
}

function calculateBatteryEnergyBetweenSoC(
    usableCapacity: number,
    startSoC: number,
    endSoC: number
): number {
    const safeUsableCapacity = Math.max(0, usableCapacity);
    const safeStartSoC = clampPercentage(startSoC);
    const safeEndSoC = clampPercentage(endSoC);

    return Math.max(0, ((safeEndSoC - safeStartSoC) * safeUsableCapacity) / 100);
}

function getNormalChargingPowerKw(chargingPowerKw: number): number {
    return Math.max(0, chargingPowerKw);
}

function getTrickleChargingPowerKw(normalPowerKw: number): number {
    if (normalPowerKw <= 0) {
        return 0;
    }

    return Math.min(normalPowerKw, TRICKLE_POWER_KW);
}

export interface FixedTariffPricing {
    type: "fixed";
    pricePerKwh: number;
}

export function parseFixedTariffPricing(
    pricePerKwh: string
): FixedTariffPricing | null {
    const normalizedPrice = pricePerKwh.trim();

    if (normalizedPrice === "") {
        return null;
    }

    const parsedPrice = parseFloat(normalizedPrice);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return null;
    }

    return {
        type: "fixed",
        pricePerKwh: parsedPrice,
    };
}

export function calculateWallEnergyFromBatteryEnergy(
    batteryEnergyKwh: number,
    chargingEfficiency: number = 1
): number {
    const safeBatteryEnergy = Math.max(0, batteryEnergyKwh);

    if (chargingEfficiency <= 0) {
        return 0;
    }

    return safeBatteryEnergy / chargingEfficiency;
}

export function calculateEnergyCost(
    energyKwh: number,
    pricing: FixedTariffPricing
): number {
    return Math.max(0, energyKwh) * pricing.pricePerKwh;
}

export function calculateCostPer100Km(
    consumption: number,
    pricing: FixedTariffPricing,
    chargingEfficiency: number = 1
): number {
    return calculateEnergyCost(
        calculateWallEnergyFromBatteryEnergy(consumption, chargingEfficiency),
        pricing
    );
}

export interface SocTimelinePoint {
    elapsedHours: number;
    soc: number;
}

export interface SocTimeline {
    totalHours: number;
    startDelayHours: number;
    isScheduled: boolean;
    isTargetReachedByDeparture: boolean;
    startSoC: number;
    targetSoC: number;
    socAtDeparture: number;
    points: SocTimelinePoint[];
}

export interface SocTimelineInput {
    usableCapacity: number;
    currentSoC: number;
    targetSoC: number;
    chargingPowerKw: number;
    // Null without a departure: charging starts now and the timeline ends at the target.
    availableDurationHours: number | null;
}

// Builds the expected SoC over time between now and departure. When there is
// enough time to reach the target, charging is delayed so it finishes exactly
// at departure; otherwise charging starts immediately and runs until departure.
export function calculateSocTimeline(input: SocTimelineInput): SocTimeline {
    const startSoC = clampPercentage(input.currentSoC);
    const targetSoC = Math.max(startSoC, clampPercentage(input.targetSoC));
    const safeUsableCapacity = Math.max(0, input.usableCapacity);
    const normalPowerKw = getNormalChargingPowerKw(input.chargingPowerKw);
    const tricklePowerKw = getTrickleChargingPowerKw(normalPowerKw);
    const normalPhaseEndSoC = Math.min(targetSoC, Math.max(startSoC, TRICKLE_SOC_THRESHOLD));
    const normalHours = getHoursBetweenSoC(
        safeUsableCapacity,
        startSoC,
        normalPhaseEndSoC,
        normalPowerKw
    );
    const trickleHours = getHoursBetweenSoC(
        safeUsableCapacity,
        normalPhaseEndSoC,
        targetSoC,
        tricklePowerKw
    );
    const chargingHours = normalHours + trickleHours;
    const totalHours = input.availableDurationHours === null
        ? (Number.isFinite(chargingHours) ? chargingHours : 0)
        : Math.max(0, input.availableDurationHours);
    const isTargetReachedByDeparture = Number.isFinite(chargingHours) && chargingHours <= totalHours;
    const startDelayHours = isTargetReachedByDeparture ? totalHours - chargingHours : 0;

    const socAt = (elapsedHours: number): number => {
        const chargingElapsed = elapsedHours - startDelayHours;

        if (chargingElapsed <= 0 || safeUsableCapacity === 0) {
            return startSoC;
        }

        if (chargingElapsed <= normalHours) {
            return Math.min(
                normalPhaseEndSoC,
                startSoC + ((normalPowerKw * chargingElapsed) / safeUsableCapacity) * 100
            );
        }

        return Math.min(
            targetSoC,
            normalPhaseEndSoC
                + ((tricklePowerKw * (chargingElapsed - normalHours)) / safeUsableCapacity) * 100
        );
    };

    const breakpoints = [
        0,
        startDelayHours,
        startDelayHours + normalHours,
        startDelayHours + chargingHours,
        totalHours,
    ]
        .filter((value) => Number.isFinite(value))
        .map((value) => Math.min(totalHours, Math.max(0, value)));
    const uniqueBreakpoints = Array.from(new Set(breakpoints)).sort((a, b) => a - b);
    const points = uniqueBreakpoints.map((elapsedHours) => ({
        elapsedHours,
        soc: socAt(elapsedHours),
    }));

    return {
        totalHours,
        startDelayHours,
        isScheduled: isTargetReachedByDeparture && startDelayHours > 0,
        isTargetReachedByDeparture,
        startSoC,
        targetSoC,
        socAtDeparture: socAt(totalHours),
        points,
    };
}

// Linear interpolation over the timeline's breakpoints (the curve is piecewise linear).
export function getSocAtElapsedHours(timeline: SocTimeline, elapsedHours: number): number {
    const { points } = timeline;

    if (points.length === 0) {
        return timeline.startSoC;
    }

    if (elapsedHours <= points[0].elapsedHours) {
        return points[0].soc;
    }

    for (let index = 1; index < points.length; index += 1) {
        const previous = points[index - 1];
        const next = points[index];

        if (elapsedHours <= next.elapsedHours) {
            const span = next.elapsedHours - previous.elapsedHours;
            const ratio = span === 0 ? 1 : (elapsedHours - previous.elapsedHours) / span;

            return previous.soc + (next.soc - previous.soc) * ratio;
        }
    }

    return points[points.length - 1].soc;
}

function getHoursBetweenSoC(
    usableCapacity: number,
    startSoC: number,
    endSoC: number,
    powerKw: number
): number {
    const energyKwh = calculateBatteryEnergyBetweenSoC(usableCapacity, startSoC, endSoC);

    if (energyKwh === 0) {
        return 0;
    }

    return powerKw > 0 ? energyKwh / powerKw : Infinity;
}
