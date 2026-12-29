import type { FlourItem } from '@/types/flour';
import type { LocalizedMessage, YeastType } from '@/domain/calculator';
import { YEAST_RATIOS } from '@/domain/calculator';
import {
  buildSchedule,
  MATURITY_MIN,
  ModelPoint,
  parsePL,
  simulateDough,
  solveYeastFreshPct,
  STRUCTURE_DEGRADED,
  YEAST_FRESH_MAX_PCT,
} from '@/domain/fermentation-model';

export type PlannerYeastType = Exclude<YeastType, 'sourdough'>;

export interface PlannerInput {
  rtBeforeHours: number;
  fridgeHours: number;
  rtAfterHours: number;
  roomTempC: number;
  fridgeTempC: number;
  /** Fixed hydration; null → middle of each flour's own range. */
  hydrationPct: number | null;
  yeastType: PlannerYeastType;
}

export interface PlannerResult {
  flour: FlourItem;
  suitable: boolean;
  reasons: LocalizedMessage[];
  hydrationPct: number;
  yeastFreshPct: number | null;
  /** Dose in the chosen yeast type, % of flour. */
  yeastPct: number | null;
  final: ModelPoint | null;
  readyAt: number | null;
}

export function flourToProfile(flour: FlourItem) {
  return {
    wIndex: flour.wIndex ?? 0,
    elasticityPL: parsePL(flour.elasticityPL),
    proteinPercentage: flour.proteinPercentage,
    minHydration: flour.minHydration,
    maxHydration: flour.maxHydration,
  };
}

export function planFlour(flour: FlourItem, input: PlannerInput): PlannerResult {
  const hydrationPct = input.hydrationPct ?? Math.round((flour.minHydration + flour.maxHydration) / 2);
  const base: PlannerResult = {
    flour,
    suitable: false,
    reasons: [],
    hydrationPct,
    yeastFreshPct: null,
    yeastPct: null,
    final: null,
    readyAt: null,
  };

  if (flour.isGlutenFree) {
    return { ...base, reasons: [{ key: 'bakemyschedule.reasons.glutenFree' }] };
  }

  const totalHours = input.rtBeforeHours + input.fridgeHours + input.rtAfterHours;
  if (totalHours <= 0) {
    return { ...base, reasons: [{ key: 'bakemyschedule.reasons.noTime' }] };
  }

  const spec = {
    flour: flourToProfile(flour),
    hydrationPct,
    schedule: buildSchedule(input),
  };
  const yeastFreshPct = solveYeastFreshPct(spec);
  if (yeastFreshPct === null) {
    return { ...base, reasons: [{ key: 'bakemyschedule.reasons.tooLittleTime', params: { max: YEAST_FRESH_MAX_PCT } }] };
  }

  const yeastPct = Math.round(yeastFreshPct * YEAST_RATIOS[input.yeastType] * 1000) / 1000;

  // The yeast dose does not depend on W, but how long the gluten lasts does.
  if (flour.wIndex === null || flour.wIndex === undefined) {
    return {
      ...base,
      yeastFreshPct,
      yeastPct,
      reasons: [{ key: 'bakemyschedule.reasons.noW', params: { hours: flour.recommendedFermentationHours } }],
    };
  }

  const sim = simulateDough({ ...spec, yeastFreshPct });
  const reasons: LocalizedMessage[] = [];
  const maturityPct = Math.round(sim.final.maturity * 100);

  if (sim.final.maturity < MATURITY_MIN) {
    reasons.push({ key: 'bakemyschedule.reasons.underMatured', params: { w: flour.wIndex, maturity: maturityPct } });
  }
  if (sim.final.structure < STRUCTURE_DEGRADED) {
    reasons.push({ key: 'bakemyschedule.reasons.degraded', params: { w: flour.wIndex, maturity: maturityPct } });
  }
  if (hydrationPct > flour.maxHydration + 3) {
    reasons.push({ key: 'bakemyschedule.reasons.hydrationHigh', params: { hydration: hydrationPct, max: flour.maxHydration } });
  } else if (hydrationPct < flour.minHydration - 2) {
    reasons.push({ key: 'bakemyschedule.reasons.hydrationLow', params: { hydration: hydrationPct, min: flour.minHydration } });
  }

  return {
    ...base,
    suitable: reasons.length === 0,
    reasons,
    yeastFreshPct,
    yeastPct,
    final: sim.final,
    readyAt: sim.events.readyAt,
  };
}

/** Suitable flours first (weakest that fits first), then the rest. */
export function planFlours(flours: FlourItem[], input: PlannerInput): PlannerResult[] {
  return flours
    .map(f => planFlour(f, input))
    .sort((a, b) => Number(b.suitable) - Number(a.suitable) || (a.flour.wIndex ?? 999) - (b.flour.wIndex ?? 999));
}

export interface ScheduleDates {
  intoFridge: Date;
  outOfFridge: Date;
  readyToBake: Date;
}

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 3_600_000);
}

/** Clock times of each step when the dough prep starts at `start`. */
export function scheduleDates(
  start: Date,
  hours: Pick<PlannerInput, 'rtBeforeHours' | 'fridgeHours' | 'rtAfterHours'>
): ScheduleDates {
  const intoFridge = addHours(start, hours.rtBeforeHours);
  const outOfFridge = addHours(intoFridge, hours.fridgeHours);
  return { intoFridge, outOfFridge, readyToBake: addHours(outOfFridge, hours.rtAfterHours) };
}

/** Value for <input type="datetime-local">, in the visitor's own time zone. */
export function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
