import { describe, it, expect } from 'vitest';
import {
    calculateChargePlan,
    calculateChargingPowerAtSoC,
    calculateCostPer100Km,
    calculateEnergyCost,
    parseFixedTariffPricing,
    calculateReachableSoCForDuration,
    calculateSlowPhaseHours,
    calculateSocTimeline,
    getSocAtElapsedHours,
    calculateTimeAndEnergyToTarget,
    calculateWallEnergyFromBatteryEnergy,
} from './calculations';

describe('calculateReachableSoCForDuration battery energy', () => {
    const capacity = 100; // 100 kWh
    const chargingPowerKw = 7.36;

    it('should calculate normal charging correctly (below 99%)', () => {
        // 1 hour at 7.36 kW = 7.36 kWh
        const result = calculateReachableSoCForDuration(capacity, 50, chargingPowerKw, 1).batteryEnergyKwh;
        expect(result).toBeCloseTo(7.36, 3);
    });

    it('should handle crossing the 99% threshold', () => {
        // Start at 98%. 1% to 99% = 1 kWh.
        // Time to 99% = 1 / 7.36 ~= 0.13587h
        // Remaining time = 1 - 0.13587 = 0.86413h
        // Trickle power = 230 * 5 / 1000 = 1.15 kW
        // Trickle energy = 1.15 * 0.86413 ~= 0.99375 kWh
        // Total = 1 + 0.99375 = 1.99375 kWh

        // Let's use a specific duration to make math cleaner if possible, 
        // but the logic is robust.
        // Let's use the same duration as the verification script:
        // duration = time_to_99 + 0.5_kwh_at_trickle_time
        const timeTo99 = 1 / 7.36;
        const timeTrickle = 0.5 / 1.15;
        const duration = timeTo99 + timeTrickle;

        const result = calculateReachableSoCForDuration(capacity, 98, chargingPowerKw, duration).batteryEnergyKwh;
        expect(result).toBeCloseTo(1.5, 3);
    });

    it('should use trickle charging immediately if starting above 99%', () => {
        // Start at 99.5%. 1 hour.
        // Should use 5A (1.15 kW)
        // Energy = 1.15 kWh
        // But capped at 100% (0.5 kWh remaining)
        const result = calculateReachableSoCForDuration(capacity, 99.5, chargingPowerKw, 1).batteryEnergyKwh;
        expect(result).toBeCloseTo(0.5, 3);
    });

    it('should not exceed 100% capacity', () => {
        // Start at 99.5%. Long duration.
        const result = calculateReachableSoCForDuration(capacity, 99.5, chargingPowerKw, 10).batteryEnergyKwh;
        expect(result).toBeCloseTo(0.5, 3);
    });

    it('should handle short duration above 99%', () => {
        // 0.1 hour at 1.15 kW = 0.115 kWh
        const result = calculateReachableSoCForDuration(capacity, 99.5, chargingPowerKw, 0.1).batteryEnergyKwh;
        expect(result).toBeCloseTo(0.115, 3);
    });

    it('should return 0 for zero duration', () => {
        const result = calculateReachableSoCForDuration(capacity, 50, chargingPowerKw, 0).batteryEnergyKwh;
        expect(result).toBe(0);
    });

    it('should charge normally from 0% SoC', () => {
        // 1 hour at 7.36 kW from empty
        const result = calculateReachableSoCForDuration(capacity, 0, chargingPowerKw, 1).batteryEnergyKwh;
        expect(result).toBeCloseTo(7.36, 3);
    });

    it('should return 0 when already at 100% SoC', () => {
        const result = calculateReachableSoCForDuration(capacity, 100, chargingPowerKw, 1).batteryEnergyKwh;
        expect(result).toBeCloseTo(0, 5);
    });

    it('should use trickle charging immediately when starting at exactly 99%', () => {
        // energyTo99 = 0, goes straight to trickle for the full duration
        // 0.5 hour at 1.15 kW = 0.575 kWh; cap = 1 kWh so no capping
        const result = calculateReachableSoCForDuration(capacity, 99, chargingPowerKw, 0.5).batteryEnergyKwh;
        expect(result).toBeCloseTo(0.575, 3);
    });

    it('should handle duration exactly equal to timeTo99 (boundary)', () => {
        // At exactly timeTo99, branch is (duration <= timeTo99) → normal power only
        const energyTo99 = (99 - 50) * capacity / 100; // 49 kWh
        const powerNormal = chargingPowerKw;
        const timeTo99 = energyTo99 / powerNormal;
        const result = calculateReachableSoCForDuration(capacity, 50, chargingPowerKw, timeTo99).batteryEnergyKwh;
        expect(result).toBeCloseTo(49, 3);
    });

    it('should calculate correctly with a different charging power', () => {
        const result = calculateReachableSoCForDuration(capacity, 50, 3.52, 1).batteryEnergyKwh;
        expect(result).toBeCloseTo(3.52, 3);
    });

    it('should use the normal power as trickle when charging power is below 1.15 kW', () => {
        const result = calculateReachableSoCForDuration(capacity, 99.5, 0.55, 0.1).batteryEnergyKwh;
        expect(result).toBeCloseTo(0.055, 3);
    });

    it('should return 0 when charging power is 0 (no charging power)', () => {
        const result = calculateReachableSoCForDuration(capacity, 50, 0, 1).batteryEnergyKwh;
        expect(result).toBeCloseTo(0, 3);
    });
});

describe('calculateChargingPowerAtSoC', () => {
    it.each([
        [7.4, 50, 7.4],
        [7.4, 98.9, 7.4],
        [7.4, 99, 1.15],
        [7.4, 99.9, 1.15],
        [7.4, 100, 0],
        [0.55, 99, 0.55],
        [0, 50, 0],
    ])('at %s kW and %s%% SoC charges at %s kW', (power, soc, expected) => {
        expect(calculateChargingPowerAtSoC(power, soc)).toBe(expected);
    });
});

describe('charging cost helpers', () => {
    const pricing = { type: 'fixed' as const, pricePerKwh: 0.25 };

    it('parses a valid fixed tariff price', () => {
        expect(parseFixedTariffPricing('0.25')).toEqual(pricing);
    });

    it('returns null for an empty fixed tariff price', () => {
        expect(parseFixedTariffPricing('')).toBeNull();
    });

    it('returns null for an invalid fixed tariff price', () => {
        expect(parseFixedTariffPricing('-1')).toBeNull();
    });

    it('treats wall energy as battery energy when efficiency is 1', () => {
        expect(calculateWallEnergyFromBatteryEnergy(12.5)).toBeCloseTo(12.5, 3);
    });

    it('converts battery energy to wall energy when efficiency is below 1', () => {
        expect(calculateWallEnergyFromBatteryEnergy(18, 0.9)).toBeCloseTo(20, 3);
    });

    it('returns 0 wall energy when efficiency is invalid', () => {
        expect(calculateWallEnergyFromBatteryEnergy(18, 0)).toBe(0);
    });

    it('calculates cost for energy', () => {
        expect(calculateEnergyCost(20, pricing)).toBeCloseTo(5, 3);
    });

    it('does not produce negative cost for negative energy', () => {
        expect(calculateEnergyCost(-5, pricing)).toBe(0);
    });

    it('calculates cost per 100 km from consumption', () => {
        expect(calculateCostPer100Km(18, pricing)).toBeCloseTo(4.5, 3);
    });

    it('calculates cost per 100 km with an efficiency factor', () => {
        expect(calculateCostPer100Km(18, pricing, 0.9)).toBeCloseTo(5, 3);
    });
});

describe('target planning helpers', () => {
    it('calculates time and energy to a target below 99%', () => {
        const result = calculateTimeAndEnergyToTarget(72, 50, 80, 2.3, 0.9);

        expect(result.targetSoC).toBe(80);
        expect(result.batteryEnergyKwh).toBeCloseTo(21.6, 3);
        expect(result.wallEnergyKwh).toBeCloseTo(24, 3);
        expect(result.timeHours).toBeCloseTo(9.391304, 5);
        expect(result.isReachable).toBe(true);
    });

    it('calculates time and energy when the target crosses into trickle charging', () => {
        const result = calculateTimeAndEnergyToTarget(100, 98, 100, 7.36);

        expect(result.targetSoC).toBe(100);
        expect(result.batteryEnergyKwh).toBeCloseTo(2, 3);
        expect(result.wallEnergyKwh).toBeCloseTo(2, 3);
        expect(result.timeHours).toBeCloseTo((1 / 7.36) + (1 / 1.15), 5);
        expect(result.isReachable).toBe(true);
    });

    it('treats a target below current SoC as the current SoC', () => {
        const result = calculateTimeAndEnergyToTarget(72, 60, 50, 2.3);

        expect(result.targetSoC).toBe(60);
        expect(result.batteryEnergyKwh).toBe(0);
        expect(result.wallEnergyKwh).toBe(0);
        expect(result.timeHours).toBe(0);
        expect(result.isReachable).toBe(true);
    });

    it('returns an unreachable target result when there is no charging power', () => {
        const result = calculateTimeAndEnergyToTarget(72, 50, 80, 0);

        expect(result.batteryEnergyKwh).toBeCloseTo(21.6, 3);
        expect(result.timeHours).toBe(Infinity);
        expect(result.isReachable).toBe(false);
    });
});

describe('duration planning helpers', () => {
    it('calculates reachable SoC for a duration that stays below 99%', () => {
        const result = calculateReachableSoCForDuration(72, 50, 2.3, 2, 0.9);

        expect(result.achievedSoC).toBeCloseTo(56.388889, 5);
        expect(result.batteryEnergyKwh).toBeCloseTo(4.6, 3);
        expect(result.wallEnergyKwh).toBeCloseTo(5.111111, 5);
        expect(result.durationHours).toBe(2);
    });

    it('calculates reachable SoC for a duration that enters trickle charging', () => {
        const result = calculateReachableSoCForDuration(100, 98, 7.36, 1);

        expect(result.achievedSoC).toBeCloseTo(99.99375, 5);
        expect(result.batteryEnergyKwh).toBeCloseTo(1.99375, 5);
        expect(result.wallEnergyKwh).toBeCloseTo(1.99375, 5);
    });

    it('returns the current SoC when there is no available duration', () => {
        const result = calculateReachableSoCForDuration(72, 50, 2.3, 0);

        expect(result.achievedSoC).toBe(50);
        expect(result.batteryEnergyKwh).toBe(0);
        expect(result.wallEnergyKwh).toBe(0);
    });

    it('returns the current SoC when there is no charging power', () => {
        const result = calculateReachableSoCForDuration(72, 50, 0, 4);

        expect(result.achievedSoC).toBe(50);
        expect(result.batteryEnergyKwh).toBe(0);
        expect(result.wallEnergyKwh).toBe(0);
    });
});

describe('calculateChargePlan', () => {
    it('returns target-only planning results when no departure duration is provided', () => {
        const result = calculateChargePlan({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 80,
            chargingPowerKw: 2.3,
            chargingEfficiency: 0.9,
        });

        expect(result.targetSoC).toBe(80);
        expect(result.batteryEnergyToTargetKwh).toBeCloseTo(21.6, 3);
        expect(result.wallEnergyToTargetKwh).toBeCloseTo(24, 3);
        expect(result.timeToTargetHours).toBeCloseTo(9.391304, 5);
        expect(result.isTargetReachable).toBe(true);
        expect(result.availableDurationHours).toBeNull();
        expect(result.isReachableByDeparture).toBeNull();
        expect(result.socAtDeparturePercent).toBeNull();
    });

    it('marks the plan as reachable when the available duration is enough', () => {
        const result = calculateChargePlan({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 80,
            chargingPowerKw: 2.3,
            availableDurationHours: 10,
        });

        expect(result.isReachableByDeparture).toBe(true);
        expect(result.socAtDeparturePercent).toBe(80);
        expect(result.batteryEnergyByDepartureKwh).toBeCloseTo(21.6, 3);
        expect(result.wallEnergyByDepartureKwh).toBeCloseTo(21.6, 3);
        expect(result.socShortfallPercent).toBe(0);
    });

    it('returns the best achievable SoC when the target is not reachable by departure', () => {
        const result = calculateChargePlan({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 80,
            chargingPowerKw: 2.3,
            availableDurationHours: 2,
            chargingEfficiency: 0.9,
        });

        expect(result.isReachableByDeparture).toBe(false);
        expect(result.socAtDeparturePercent).toBeCloseTo(56.388889, 5);
        expect(result.batteryEnergyByDepartureKwh).toBeCloseTo(4.6, 3);
        expect(result.wallEnergyByDepartureKwh).toBeCloseTo(5.111111, 5);
        expect(result.socShortfallPercent).toBeCloseTo(23.611111, 5);
    });

    it('handles zero available duration as an immediate departure constraint', () => {
        const result = calculateChargePlan({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 80,
            chargingPowerKw: 2.3,
            availableDurationHours: 0,
        });

        expect(result.isReachableByDeparture).toBe(false);
        expect(result.socAtDeparturePercent).toBe(50);
        expect(result.batteryEnergyByDepartureKwh).toBe(0);
        expect(result.wallEnergyByDepartureKwh).toBe(0);
        expect(result.socShortfallPercent).toBe(30);
    });
});

describe('calculateSocTimeline', () => {
    it('delays the start so charging finishes exactly at departure', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 70,
            chargingPowerKw: 2.3,
            availableDurationHours: 10,
        });
        const chargingHours = 14.4 / 2.3;

        expect(timeline.isTargetReachedByDeparture).toBe(true);
        expect(timeline.isScheduled).toBe(true);
        expect(timeline.startDelayHours).toBeCloseTo(10 - chargingHours, 6);
        expect(timeline.socAtDeparture).toBeCloseTo(70, 6);
        expect(timeline.points.map((point) => point.soc)).toEqual([50, 50, 70]);
        expect(timeline.points[1].elapsedHours).toBeCloseTo(10 - chargingHours, 6);
        expect(timeline.points[2].elapsedHours).toBe(10);
    });

    it('starts immediately and falls short when there is not enough time', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 80,
            chargingPowerKw: 2.3,
            availableDurationHours: 8,
        });
        const expected = calculateReachableSoCForDuration(72, 50, 2.3, 8).achievedSoC;

        expect(timeline.isTargetReachedByDeparture).toBe(false);
        expect(timeline.isScheduled).toBe(false);
        expect(timeline.startDelayHours).toBe(0);
        expect(timeline.socAtDeparture).toBeCloseTo(expected, 6);
        expect(timeline.points).toHaveLength(2);
    });

    it('includes the slower trickle phase above 99% when scheduling', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 98,
            targetSoC: 100,
            chargingPowerKw: 2.3,
            availableDurationHours: 2,
        });
        const normalHours = 0.72 / 2.3;
        const trickleHours = 0.72 / 1.15;

        expect(timeline.startDelayHours).toBeCloseTo(2 - normalHours - trickleHours, 6);
        expect(timeline.points.map((point) => point.soc)).toEqual([98, 98, 99, 100]);
    });

    it('does not delay when the window exactly fits', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 70,
            chargingPowerKw: 2.3,
            availableDurationHours: 14.4 / 2.3,
        });

        expect(timeline.isTargetReachedByDeparture).toBe(true);
        expect(timeline.isScheduled).toBe(false);
        expect(timeline.socAtDeparture).toBeCloseTo(70, 6);
    });

    it.each([70, 100])('ends when %d%% is reached if there is no departure', (targetSoC) => {
        const input = { usableCapacity: 72, currentSoC: 50, targetSoC, chargingPowerKw: 2.3 };
        const timeline = calculateSocTimeline({ ...input, availableDurationHours: null });

        expect(timeline.totalHours).toBeCloseTo(calculateChargePlan(input).timeToTargetHours, 6);
        expect(timeline.isScheduled).toBe(false);
        expect(timeline.isTargetReachedByDeparture).toBe(true);
        expect(timeline.socAtDeparture).toBeCloseTo(targetSoC, 6);
    });

    it('is empty without a departure or charging power', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 80,
            chargingPowerKw: 0,
            availableDurationHours: null,
        });

        expect(timeline.totalHours).toBe(0);
        expect(timeline.isTargetReachedByDeparture).toBe(false);
    });

    it('stays flat when charging power is zero', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 40,
            targetSoC: 80,
            chargingPowerKw: 0,
            availableDurationHours: 5,
        });

        expect(timeline.isTargetReachedByDeparture).toBe(false);
        expect(timeline.socAtDeparture).toBe(40);
        expect(timeline.points.every((point) => Number.isFinite(point.elapsedHours))).toBe(true);
    });

    it('interpolates SoC at any elapsed time', () => {
        const timeline = calculateSocTimeline({
            usableCapacity: 72,
            currentSoC: 50,
            targetSoC: 70,
            chargingPowerKw: 2.3,
            availableDurationHours: 10,
        });
        const start = timeline.startDelayHours;

        expect(getSocAtElapsedHours(timeline, 0)).toBe(50);
        expect(getSocAtElapsedHours(timeline, start / 2)).toBe(50);
        expect(getSocAtElapsedHours(timeline, start + 1)).toBeCloseTo(50 + (2.3 / 72) * 100, 6);
        expect(getSocAtElapsedHours(timeline, 10)).toBeCloseTo(70, 6);
        expect(getSocAtElapsedHours(timeline, 12)).toBeCloseTo(70, 6);
    });
});

describe('calculateSlowPhaseHours', () => {
    it('returns the time for the last 1% when charging to 100%', () => {
        // 0.72 kWh at 1.15 kW
        expect(calculateSlowPhaseHours(72, 50, 100, 7.4)).toBeCloseTo(0.72 / 1.15, 5);
        expect(calculateSlowPhaseHours(72, 99, 100, 7.4)).toBeCloseTo(0.72 / 1.15, 5);
    });

    it('returns 0 when the target does not go past 99%', () => {
        expect(calculateSlowPhaseHours(72, 50, 99, 7.4)).toBe(0);
    });

    it('returns 0 when the battery is already full', () => {
        expect(calculateSlowPhaseHours(72, 100, 100, 7.4)).toBe(0);
    });

    it('returns 0 when the configured power is no faster than trickle', () => {
        expect(calculateSlowPhaseHours(72, 50, 100, 1.15)).toBe(0);
        expect(calculateSlowPhaseHours(72, 50, 100, 0)).toBe(0);
    });
});

describe('charging without power', () => {
    it.each([50, 99])('never reaches the target from %d%%', (currentSoC) => {
        const result = calculateTimeAndEnergyToTarget(72, currentSoC, 100, 0);

        expect(result.timeHours).toBe(Infinity);
        expect(result.isReachable).toBe(false);
        expect(result.batteryEnergyKwh).toBeCloseTo(((100 - currentSoC) * 72) / 100, 6);
    });
});
