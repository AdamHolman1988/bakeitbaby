import { describe, it, expect } from 'vitest';
import {
  buildSchedule,
  CO2_G_PER_G_YEAST_PER_H_27C,
  co2MlPerMg,
  ctmi,
  gasTempFactor,
  remainingLifeHours,
  simulateDough,
  solveYeastFreshPct,
  STRUCTURE_DEGRADED,
  MATURITY_MIN,
  parsePL,
} from '@/domain/fermentation-model';
import { planFlours } from '@/domain/bake-planner';
import { calculateDough, YEAST_RATIOS } from '@/domain/calculator';
import { PRESET_FLOURS } from '@/types/flour';

const flour = (wIndex: number) => ({ wIndex, elasticityPL: 0.55, maxHydration: 62 });
const schedule = (rtBeforeHours: number, fridgeHours: number, rtAfterHours: number, roomTempC = 22) =>
  buildSchedule({ rtBeforeHours, fridgeHours, rtAfterHours, roomTempC, fridgeTempC: 4 });

describe('fermentation model: physical anchors', () => {
  it('derives yeast CO2 output from Hibberd & Parker (0.9 µg/s/g dough, 2 % yeast)', () => {
    expect(CO2_G_PER_G_YEAST_PER_H_27C).toBeCloseTo(0.2657, 3);
  });

  it('converts CO2 mass to volume with the ideal gas law', () => {
    expect(co2MlPerMg(27)).toBeCloseTo(0.5597, 3);
  });

  it('triples gas production per 9 °C and peaks below the yeast maximum', () => {
    expect(gasTempFactor(27)).toBeCloseTo(1, 5);
    expect(gasTempFactor(18)).toBeCloseTo(1 / 3, 5);
    expect(gasTempFactor(40)).toBeLessThan(gasTempFactor(35));
    expect(gasTempFactor(46)).toBe(0);
  });

  it('stops yeast growth near fridge temperature (CTMI, Salvadó et al. 2011)', () => {
    expect(ctmi(32.27)).toBeCloseTo(1, 2);
    expect(ctmi(4)).toBeLessThan(0.01);
  });

  it('parses P/L ranges', () => {
    expect(parsePL('0.50–0.60')).toBeCloseTo(0.55, 5);
    expect(parsePL('0,60')).toBeCloseTo(0.6, 5);
    expect(parsePL(null)).toBeNull();
  });
});

describe('fermentation model: yeast for a schedule', () => {
  it('needs roughly 1–3 % fresh yeast for a 2 h dough at 24 °C', () => {
    const y = solveYeastFreshPct({ flour: flour(220), hydrationPct: 58, schedule: schedule(2, 0, 0, 24) })!;
    expect(y).toBeGreaterThan(1);
    expect(y).toBeLessThan(3);
  });

  it('lands in the common 0.08–0.25 % instant-yeast range for 2 h + 24 h cold + 4 h', () => {
    const y = solveYeastFreshPct({ flour: flour(300), hydrationPct: 65, schedule: schedule(2, 24, 4) })!;
    const instant = y * YEAST_RATIOS.instant_dry;
    expect(instant).toBeGreaterThan(0.08);
    expect(instant).toBeLessThan(0.25);
  });

  it('needs less yeast the longer the dough ferments', () => {
    const short = solveYeastFreshPct({ flour: flour(260), hydrationPct: 60, schedule: schedule(4, 0, 0) })!;
    const long = solveYeastFreshPct({ flour: flour(260), hydrationPct: 60, schedule: schedule(12, 0, 0) })!;
    expect(long).toBeLessThan(short);
  });

  it('produces more gas with more yeast', () => {
    const base = { flour: flour(260), hydrationPct: 60, schedule: schedule(6, 0, 0) };
    expect(simulateDough({ ...base, yeastFreshPct: 0.5 }).final.gasIndex).toBeGreaterThan(
      simulateDough({ ...base, yeastFreshPct: 0.2 }).final.gasIndex
    );
  });
});

describe('fermentation model: gluten maturity', () => {
  it('leaves a very strong flour under-matured after 2 h', () => {
    const r = simulateDough({ flour: flour(380), hydrationPct: 70, yeastFreshPct: 2, schedule: schedule(2, 0, 0, 24) });
    expect(r.final.maturity).toBeLessThan(MATURITY_MIN);
  });

  it('degrades a weak flour over a long room-temperature ferment', () => {
    const r = simulateDough({ flour: flour(180), hydrationPct: 55, yeastFreshPct: 0.2, schedule: schedule(12, 0, 0) });
    expect(r.final.structure).toBeLessThan(STRUCTURE_DEGRADED);
    expect(r.events.degradedAt).not.toBeNull();
  });

  it('keeps a strong flour healthy through 24 h cold', () => {
    const r = simulateDough({ flour: flour(300), hydrationPct: 65, yeastFreshPct: 0.45, schedule: schedule(2, 24, 4) });
    expect(r.final.structure).toBeGreaterThan(STRUCTURE_DEGRADED);
    expect(r.final.maturity).toBeGreaterThan(MATURITY_MIN);
  });

  it('carries preferment flour maturity into the final dough', () => {
    const base = { flour: flour(330), hydrationPct: 68, yeastFreshPct: 0.1, schedule: schedule(2, 0, 2) };
    const direct = simulateDough(base);
    const biga = simulateDough({
      ...base,
      preferments: [{ kind: 'biga', flourPct: 50, hydrationPct: 50, yeastFreshPct: 1, hours: 18, tempC: 18 }],
    });
    expect(biga.prefermentStates[0].maturity).toBeGreaterThan(0);
    expect(biga.final.maturity).toBeGreaterThan(direct.final.maturity);
    expect(biga.final.gasIndex).toBeGreaterThan(direct.final.gasIndex);
  });

  it('keeps leftover dough longer in the fridge than at room temperature', () => {
    const spec = { flour: flour(260), hydrationPct: 60, yeastFreshPct: 0.3, schedule: schedule(4, 0, 0) };
    const fridge = remainingLifeHours(spec, 4);
    const room = remainingLifeHours(spec, 22);
    expect(room).not.toBeNull();
    expect(fridge === null || fridge > room!).toBe(true);
  });
});

describe('BakeMySchedule planner', () => {
  it('only offers weak/medium flours for 2 h at room temperature', () => {
    const results = planFlours(PRESET_FLOURS, {
      rtBeforeHours: 2,
      fridgeHours: 0,
      rtAfterHours: 0,
      roomTempC: 24,
      fridgeTempC: 4,
      hydrationPct: null,
      yeastType: 'instant_dry',
    });
    const suitable = results.filter(r => r.suitable);
    expect(suitable.length).toBeGreaterThan(0);
    for (const r of suitable) expect(r.flour.wIndex!).toBeLessThanOrEqual(220);
    for (const r of suitable) expect(r.yeastPct).toBeCloseTo(r.yeastFreshPct! * YEAST_RATIOS.instant_dry, 3);
    expect(results.find(r => r.flour.wIndex === 360)!.suitable).toBe(false);
  });

  it('rejects gluten-free flours without a W index', () => {
    const results = planFlours(PRESET_FLOURS.filter(f => f.isGlutenFree), {
      rtBeforeHours: 4, fridgeHours: 0, rtAfterHours: 0, roomTempC: 22, fridgeTempC: 4, hydrationPct: null, yeastType: 'fresh',
    });
    expect(results.every(r => !r.suitable && r.reasons[0].key === 'bakemyschedule.reasons.glutenFree')).toBe(true);
  });
});

describe('calculator uses the same model', () => {
  it('derives direct-dough yeast from time, temperature and flour', () => {
    const common = {
      pizzasCount: 4, ballWeightGrams: 260, hydrationPercentage: 60, yeastType: 'fresh' as const,
      saltPercentage: 2.8, tempRoomCelsius: 22, flourWIndex: 300,
    };
    const quick = calculateDough({ ...common, hoursRoomTemp: 3, hoursColdTemp: 0 });
    const cold = calculateDough({ ...common, hoursRoomTemp: 6, hoursColdTemp: 24 });
    expect(quick.percentages.yeast).toBeGreaterThan(cold.percentages.yeast);
    const expected = solveYeastFreshPct({
      flour: { wIndex: 300 }, hydrationPct: 60, saltPct: 2.8, oilPct: 0, sugarPct: 0,
      schedule: buildSchedule({ rtBeforeHours: 2, fridgeHours: 24, rtAfterHours: 4, roomTempC: 22, fridgeTempC: 4 }),
    })!;
    expect(cold.percentages.yeast).toBeCloseTo(expected, 2);
  });
});
