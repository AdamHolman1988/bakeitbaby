/**
 * Fermentation model shared by BakeLab, BakeMySchedule and the main calculator.
 *
 * It simulates one gram of dough hour by hour: yeast population, CO2 production,
 * CO2 dissolved in the dough, free gas volume, water absorption and gluten
 * maturity/degradation. Every constant below is either a measured value (with its
 * source) or a calibration choice (marked CALIBRATED). BakeMath explains each one.
 */

// ---------------------------------------------------------------------------
// Physical & biological constants
// ---------------------------------------------------------------------------

/** Universal gas constant, J/(mol·K). */
export const R_GAS = 8.314;
/** Molar mass of CO2, g/mol. */
export const M_CO2 = 44.01;
/** Atmospheric pressure, Pa. */
export const P_ATM = 101325;

/**
 * Hibberd & Parker (1976), Cereal Chem. 53:338: steady CO2 production of
 * ≈ 0.9 µg/s per gram of dough at 27 °C for a dough with 2 % yeast, 58 % water,
 * 2 % salt and 2 % fat (baker's percentages).
 */
export const HP_RATE_UG_PER_S_PER_G_DOUGH = 0.9;
export const HP_REF_TEMP_C = 27;
export const HP_REF_DOUGH_PCT = 100 + 58 + 2 + 2 + 2; // 164
export const HP_REF_YEAST_PCT = 2;
/**
 * Hibberd & Parker (1976): equivalent volume of CO2 dissolved in the dough,
 * Vc = 0.81 mL/g at 27 °C (solubility constant kc = 1.44 × 10⁻³ g/atm per g dough).
 */
export const HP_KC_G_PER_ATM_PER_G = 1.44e-3;
export const HP_REF_WATER_PCT = 58;

/** CO2 produced per gram of fresh (compressed) yeast per hour at 27 °C, derived from HP. */
export const CO2_G_PER_G_YEAST_PER_H_27C =
  (HP_RATE_UG_PER_S_PER_G_DOUGH * 1e-6 * 3600 * HP_REF_DOUGH_PCT) / HP_REF_YEAST_PCT;

/**
 * Induction period after mixing (HP Fig. 5): the rate starts at ≈ 50 % of the
 * steady value and reaches it after ≈ 2000 s. Modelled as 1 − 0.5·e^(−t/τ).
 */
export const INDUCTION_START_FRACTION = 0.5;
export const INDUCTION_TAU_H = 0.2;

/**
 * Hamelman, "Bread" (2nd ed.): fermentation speed roughly triples per 9 °C.
 * Used for gas production up to the optimum; above it activity falls to zero
 * at the yeast's maximum temperature.
 */
export const GAS_TEMP_MULTIPLIER_PER_STEP = 3;
export const GAS_TEMP_STEP_C = 9;
export const GAS_TEMP_PEAK_C = 35;

/**
 * Salvadó et al. (2011), Appl. Environ. Microbiol. 77:2292: cardinal growth
 * temperatures of S. cerevisiae (species means).
 */
export const YEAST_T_MIN_C = 2.84;
export const YEAST_T_OPT_C = 32.27;
export const YEAST_T_MAX_C = 45.39;
/** Salvadó et al. (2011): μopt in lab medium ≈ 0.368 h⁻¹. */
export const YEAST_MU_OPT_MEDIUM = 0.368;
/** CALIBRATED: growth in dough is far slower than in broth (low water activity, salt). */
export const YEAST_MU_OPT_DOUGH = 0.12;
/** CALIBRATED: yeast population cap, fresh-yeast equivalent % of flour. */
export const YEAST_CAPACITY_PCT = 1.5;

/** CO2 solubility in water (g/kg at 1 atm), from standard tables, used to scale kc with temperature. */
const CO2_WATER_SOLUBILITY: Array<[number, number]> = [
  [0, 3.35],
  [5, 2.77],
  [10, 2.32],
  [15, 1.97],
  [20, 1.69],
  [25, 1.45],
  [30, 1.25],
  [40, 0.97],
  [50, 0.76],
];

/** Glucose → 2 ethanol + 2 CO2: 88.02 g CO2 per 180.16 g glucose. */
export const CO2_PER_GLUCOSE = (2 * M_CO2) / 180.16;
/**
 * CALIBRATED: free fermentable sugars in white flour, % of flour. HP saw a constant
 * rate for ≈ 2 h at 2 % yeast without added sugar, which needs ≈ 2 % available sugar.
 */
export const FLOUR_FREE_SUGAR_PCT = 2.0;
/**
 * Maltose released by amylase per hour, % of flour. HP's flour had a diastatic
 * activity of 16 mg maltose per 10 g flour (per hour) → 0.16 %/h. Ceiling CALIBRATED.
 */
export const AMYLASE_SUGAR_PCT_PER_H = 0.16;
export const AMYLASE_SUGAR_MAX_PCT = 3.0;
/** CALIBRATED: half-saturation of yeast fermentation on sugar (Monod), % of flour. */
export const SUGAR_HALF_SAT_PCT = 0.1;

/** Specific volume of freshly mixed dough incl. entrained air, mL/g (density ≈ 1.2 g/mL). */
export const DOUGH_INITIAL_SPECIFIC_VOLUME = 1 / 1.2;
/**
 * CALIBRATED: share of that volume that is air entrained during mixing. These bubbles
 * are the nuclei CO2 diffuses into, so dough starts to rise before it is CO2-saturated.
 */
export const ENTRAINED_AIR_FRACTION = 0.1;

/**
 * CALIBRATED against the app's W matrix (2–4 h RT for W 180 up to 48–72 h cold for W 380):
 * fermentation tolerance in hours at 22 °C, tol(W) = 5·e^((W−180)/88).
 */
export const TOLERANCE_BASE_H = 5;
export const TOLERANCE_W_REF = 180;
export const TOLERANCE_W_SCALE = 88;
/** Typical enzyme Q10 ≈ 2: maturation slows ~3.5× between 22 °C and 4 °C. */
export const ENZYME_Q10 = 2;
export const ENZYME_REF_TEMP_C = 22;
/** Maturity below this fraction of the flour's tolerance → gluten still tight. */
export const MATURITY_MIN = 0.25;
/** Structure score below which the gluten network is considered degraded. */
export const STRUCTURE_DEGRADED = 0.6;

/** CALIBRATED: time constant of flour hydration at 22 °C, h (autolysis-scale). */
export const ABSORPTION_TAU_H = 0.33;
export const ABSORPTION_Q10 = 1.5;
/** Oyeyinka & Bassey (2025): water absorption follows P/L (r = 0.94), not protein. */
export const ABSORPTION_PL_SLOPE = 8;

/** Gas index (free CO2 volume / initial dough volume) window for a ready pizza dough. */
export const GAS_INDEX_READY = 1.0;
export const GAS_INDEX_TARGET = 1.25;
export const GAS_INDEX_OVER = 3.5;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FlourProfile {
  wIndex: number;
  elasticityPL?: number | null;
  proteinPercentage?: number | null;
  minHydration?: number;
  maxHydration?: number;
}

export interface ScheduleSegment {
  hours: number;
  tempC: number;
  kind: 'room' | 'fridge';
  /** Degas (knock back / ball) at the start of this segment. */
  degas?: boolean;
}

export interface PrefermentSpec {
  kind: 'biga' | 'poolish';
  /** Share of total flour in the preferment, %. */
  flourPct: number;
  hydrationPct: number;
  /** Fresh-yeast equivalent % of the preferment's flour. */
  yeastFreshPct: number;
  hours: number;
  tempC: number;
}

export interface DoughSpec {
  flour: FlourProfile;
  hydrationPct: number;
  saltPct?: number;
  sugarPct?: number;
  oilPct?: number;
  /** Fresh-yeast equivalent % of total flour added at final mix. */
  yeastFreshPct: number;
  preferments?: PrefermentSpec[];
  schedule: ScheduleSegment[];
}

export interface ModelPoint {
  t: number;
  tempC: number;
  /** Free gas volume relative to initial dough volume since last degas. */
  riseRatio: number;
  /** Cumulative gas index over the whole schedule. */
  gasIndex: number;
  /** CO2 produced, mg per g dough (cumulative). */
  co2MgPerG: number;
  /** CO2 held in solution, mg per g dough. */
  co2DissolvedMgPerG: number;
  yeastMultiplier: number;
  /** Water bound by flour, % of flour weight. */
  absorbedPct: number;
  /** Free (unbound) water, % of flour weight. */
  freeWaterPct: number;
  /** Maturity as fraction of flour tolerance (flour-weighted). */
  maturity: number;
  /** Gluten structure score 0–1. */
  structure: number;
  /** Remaining fermentable sugar, % of flour. */
  sugarPct: number;
}

export interface ModelEvents {
  readyAt: number | null;
  degradedAt: number | null;
  overfermentedAt: number | null;
}

export interface ModelResult {
  points: ModelPoint[];
  events: ModelEvents;
  final: ModelPoint;
  totalHours: number;
  /** Preferment states at the moment of final mix. */
  prefermentStates: Array<{ kind: PrefermentSpec['kind']; maturity: number; yeastMultiplier: number; sugarPct: number }>;
}

// ---------------------------------------------------------------------------
// Rate functions
// ---------------------------------------------------------------------------

/** Relative gas-production activity of yeast, 1.0 at 27 °C. */
export function gasTempFactor(tempC: number): number {
  if (tempC <= 0 || tempC >= YEAST_T_MAX_C) return 0;
  const rising = (t: number) => Math.pow(GAS_TEMP_MULTIPLIER_PER_STEP, (t - HP_REF_TEMP_C) / GAS_TEMP_STEP_C);
  if (tempC <= GAS_TEMP_PEAK_C) return rising(tempC);
  return (rising(GAS_TEMP_PEAK_C) * (YEAST_T_MAX_C - tempC)) / (YEAST_T_MAX_C - GAS_TEMP_PEAK_C);
}

/** Rosso et al. (1993) cardinal temperature model with inflection (CTMI), 0–1. */
export function ctmi(tempC: number, tMin = YEAST_T_MIN_C, tOpt = YEAST_T_OPT_C, tMax = YEAST_T_MAX_C): number {
  if (tempC <= tMin || tempC >= tMax) return 0;
  const num = (tempC - tMax) * Math.pow(tempC - tMin, 2);
  const den = (tOpt - tMin) * ((tOpt - tMin) * (tempC - tOpt) - (tOpt - tMax) * (tOpt + tMin - 2 * tempC));
  return Math.max(0, num / den);
}

export function enzymeFactor(tempC: number): number {
  return Math.pow(ENZYME_Q10, (tempC - ENZYME_REF_TEMP_C) / 10);
}

/** Fermentation tolerance of a flour in hours at 22 °C. */
export function flourToleranceHours(wIndex: number): number {
  return TOLERANCE_BASE_H * Math.exp((wIndex - TOLERANCE_W_REF) / TOLERANCE_W_SCALE);
}

/** Wetter doughs mature faster: enzymes and acids diffuse more freely. CALIBRATED. */
export function hydrationMaturityFactor(hydrationPct: number): number {
  return Math.max(0.8, Math.min(1.5, 1 + 0.02 * (hydrationPct - 60)));
}

/** Structure score as a function of maturity (logistic-style decay past 1.0). */
export function structureFromMaturity(maturity: number): number {
  return 1 / (1 + Math.pow(Math.max(0, maturity) / 1.15, 6));
}

/** CO2 solubility in water relative to 27 °C. */
export function co2SolubilityFactor(tempC: number): number {
  const at = (t: number) => {
    const table = CO2_WATER_SOLUBILITY;
    if (t <= table[0][0]) return table[0][1];
    for (let i = 1; i < table.length; i++) {
      if (t <= table[i][0]) {
        const [t0, s0] = table[i - 1];
        const [t1, s1] = table[i];
        return s0 + ((s1 - s0) * (t - t0)) / (t1 - t0);
      }
    }
    return table[table.length - 1][1];
  };
  return at(tempC) / at(HP_REF_TEMP_C);
}

/** Volume (mL) of 1 mg CO2 at the given temperature and 1 atm. */
export function co2MlPerMg(tempC: number): number {
  return ((1e-3 / M_CO2) * R_GAS * (tempC + 273.15)) / P_ATM * 1e6;
}

/**
 * Splits CO2 between solution and bubbles that also hold entrained air, at 1 atm
 * (HP eqs. 3–8): total = kc·Pc + n_gas with Pc = n_gas / (n_air + n_gas).
 * Returns CO2 moles in the gas phase per g dough.
 */
export function co2GasMoles(totalMg: number, airMol: number, dissolvedCapMg: number): number {
  const c = totalMg / 1000 / M_CO2;
  const k = dissolvedCapMg / 1000 / M_CO2;
  const b = airMol + k - c;
  return Math.max(0, (-b + Math.sqrt(b * b + 4 * c * airMol)) / 2);
}

/** Gas volume (mL) of n moles at the given temperature and 1 atm. */
export function molesToMl(mol: number, tempC: number): number {
  return ((mol * R_GAS * (tempC + 273.15)) / P_ATM) * 1e6;
}

/** Equilibrium water absorption of the flour, % of flour weight. */
export function flourAbsorptionCapacity(flour: FlourProfile): number {
  const base =
    flour.maxHydration ??
    Math.max(50, Math.min(85, 50 + (flour.wIndex - 180) * 0.1));
  const pl = flour.elasticityPL ?? 0.55;
  return base + ABSORPTION_PL_SLOPE * (pl - 0.55);
}

/** Parses '0.50–0.60' / '0.55' style P/L strings to a midpoint number. */
export function parsePL(value: string | null | undefined): number | null {
  if (!value) return null;
  const nums = value.replace(/,/g, '.').match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

const DT_H = 0.05;
const SAMPLE_EVERY_H = 0.25;

interface YeastState {
  /** Fresh-yeast equivalent, % of the relevant flour. */
  yeastPct: number;
  sugarPct: number;
  amylaseReleasedPct: number;
  maturity: number;
}

function stepYeast(state: YeastState, tempC: number, hydrationPct: number, toleranceH: number, dt: number) {
  const mu = YEAST_MU_OPT_DOUGH * ctmi(tempC);
  const cap = Math.max(YEAST_CAPACITY_PCT, state.yeastPct);
  state.yeastPct += mu * state.yeastPct * (1 - state.yeastPct / cap) * dt;

  const release = Math.min(
    AMYLASE_SUGAR_PCT_PER_H * enzymeFactor(tempC) * dt,
    Math.max(0, AMYLASE_SUGAR_MAX_PCT - state.amylaseReleasedPct)
  );
  state.amylaseReleasedPct += release;
  state.sugarPct += release;

  state.maturity += (enzymeFactor(tempC) * hydrationMaturityFactor(hydrationPct) * dt) / toleranceH;
}

/** CO2 (g per g flour) produced in dt by a yeast state; consumes sugar. */
function produceCo2PerFlour(state: YeastState, tempC: number, inductionFactor: number, dt: number): number {
  const monod = state.sugarPct / (SUGAR_HALF_SAT_PCT + state.sugarPct);
  const co2 =
    (state.yeastPct / 100) * CO2_G_PER_G_YEAST_PER_H_27C * gasTempFactor(tempC) * inductionFactor * monod * dt;
  const sugarUsedPct = ((co2 / CO2_PER_GLUCOSE) * 100);
  const used = Math.min(sugarUsedPct, state.sugarPct);
  state.sugarPct -= used;
  return (used / 100) * CO2_PER_GLUCOSE;
}

export function simulateDough(spec: DoughSpec): ModelResult {
  const toleranceH = flourToleranceHours(spec.flour.wIndex);
  const capacity = flourAbsorptionCapacity(spec.flour);
  const salt = spec.saltPct ?? 2.8;
  const oil = spec.oilPct ?? 0;
  const sugar = spec.sugarPct ?? 0;

  // 1) Ferment each preferment on its own.
  const preferments = (spec.preferments ?? []).filter(p => p.flourPct > 0 && p.hours >= 0);
  const prefStates = preferments.map(p => {
    const st: YeastState = { yeastPct: p.yeastFreshPct, sugarPct: FLOUR_FREE_SUGAR_PCT, amylaseReleasedPct: 0, maturity: 0 };
    const steps = Math.round(p.hours / DT_H);
    for (let i = 0; i < steps; i++) {
      stepYeast(st, p.tempC, p.hydrationPct, toleranceH, DT_H);
      produceCo2PerFlour(st, p.tempC, 1, DT_H);
    }
    return { spec: p, state: st, initialYeastPct: p.yeastFreshPct };
  });

  // 2) Final dough: flour fractions keep their own maturity, yeast and sugar pool together.
  const prefFlourFrac = Math.min(1, prefStates.reduce((s, p) => s + p.spec.flourPct / 100, 0));
  const freshFrac = 1 - prefFlourFrac;
  const fractions = [
    ...prefStates.map(p => ({ frac: p.spec.flourPct / 100, maturity: p.state.maturity })),
    { frac: freshFrac, maturity: 0 },
  ].filter(f => f.frac > 0);

  const pooled: YeastState = {
    yeastPct: spec.yeastFreshPct + prefStates.reduce((s, p) => s + (p.spec.flourPct / 100) * p.state.yeastPct, 0),
    sugarPct:
      sugar +
      freshFrac * FLOUR_FREE_SUGAR_PCT +
      prefStates.reduce((s, p) => s + (p.spec.flourPct / 100) * p.state.sugarPct, 0),
    amylaseReleasedPct: prefStates.reduce((s, p) => s + (p.spec.flourPct / 100) * p.state.amylaseReleasedPct, 0),
    maturity: 0,
  };
  const initialYeast = Math.max(1e-9, pooled.yeastPct);

  const doughPct = 100 + spec.hydrationPct + salt + oil + sugar + pooled.yeastPct;
  const flourPerGramDough = 100 / doughPct;
  const waterPerGramDough = spec.hydrationPct / doughPct;
  const kcScale = waterPerGramDough / (HP_REF_WATER_PCT / HP_REF_DOUGH_PCT);
  // Preferment flour arrives saturated with CO2.
  const firstTemp = spec.schedule[0]?.tempC ?? 22;
  const dissolvedCapMg = (t: number) => HP_KC_G_PER_ATM_PER_G * kcScale * co2SolubilityFactor(t) * 1000;
  let co2TotalMg = prefFlourFrac * dissolvedCapMg(firstTemp);
  let co2ProducedMg = 0;
  const prefCo2Mg = co2TotalMg;
  const airMol0 = ((ENTRAINED_AIR_FRACTION * DOUGH_INITIAL_SPECIFIC_VOLUME * 1e-6) * P_ATM) / (R_GAS * (firstTemp + 273.15));
  const solidVolume = DOUGH_INITIAL_SPECIFIC_VOLUME * (1 - ENTRAINED_AIR_FRACTION);
  let airMol = airMol0;
  const doughVolume = (totalMg: number, air: number, tempC: number) =>
    solidVolume + molesToMl(air + co2GasMoles(totalMg, air, dissolvedCapMg(tempC)), tempC);
  let volumeAtDegas = doughVolume(co2TotalMg, airMol, firstTemp);
  // Hydration of fresh flour; preferment flour is already hydrated.
  let hydratedFrac = prefFlourFrac;

  const points: ModelPoint[] = [];
  const events: ModelEvents = { readyAt: null, degradedAt: null, overfermentedAt: null };
  let t = 0;
  let activityTime = 0;
  let nextSample = 0;

  const snapshot = (tempC: number): ModelPoint => {
    const maturity = fractions.reduce((s, f) => s + f.frac * f.maturity, 0);
    const structure = fractions.reduce((s, f) => s + f.frac * structureFromMaturity(f.maturity), 0);
    const volume = doughVolume(co2TotalMg, airMol, tempC);
    const retention = 0.4 + 0.6 * structure;
    const cap = dissolvedCapMg(tempC);
    const absorbed = Math.min(capacity, capacity * hydratedFrac);
    return {
      t: Math.round(t * 100) / 100,
      tempC,
      riseRatio: 1 + (Math.max(0, volume - volumeAtDegas) * retention) / volumeAtDegas,
      // CO2 gas the dough would hold had it never been knocked back.
      gasIndex:
        molesToMl(co2GasMoles(prefCo2Mg + co2ProducedMg, airMol0, cap), tempC) / DOUGH_INITIAL_SPECIFIC_VOLUME,
      co2MgPerG: co2ProducedMg,
      co2DissolvedMgPerG: co2TotalMg - co2GasMoles(co2TotalMg, airMol, cap) * M_CO2 * 1000,
      yeastMultiplier: pooled.yeastPct / initialYeast,
      absorbedPct: Math.min(spec.hydrationPct, absorbed),
      freeWaterPct: Math.max(0, spec.hydrationPct - absorbed),
      maturity,
      structure,
      sugarPct: pooled.sugarPct,
    };
  };

  for (const seg of spec.schedule) {
    if (seg.degas) {
      // Knocking back expels most of the gas phase (CO2 and air); dissolved CO2 stays.
      const gasCo2Mg = co2GasMoles(co2TotalMg, airMol, dissolvedCapMg(seg.tempC)) * M_CO2 * 1000;
      co2TotalMg -= gasCo2Mg * 0.8;
      airMol *= 0.2;
      volumeAtDegas = doughVolume(co2TotalMg, airMol, seg.tempC);
    }
    const steps = Math.max(0, Math.round(seg.hours / DT_H));
    for (let i = 0; i < steps; i++) {
      if (t >= nextSample - 1e-9) {
        points.push(snapshot(seg.tempC));
        nextSample += SAMPLE_EVERY_H;
      }
      const induction = 1 - INDUCTION_START_FRACTION * Math.exp(-activityTime / INDUCTION_TAU_H);
      stepYeast(pooled, seg.tempC, spec.hydrationPct, toleranceH, DT_H);
      for (const f of fractions) {
        f.maturity += (enzymeFactor(seg.tempC) * hydrationMaturityFactor(spec.hydrationPct) * DT_H) / toleranceH;
      }
      const co2g = produceCo2PerFlour(pooled, seg.tempC, induction, DT_H);
      const co2Mg = co2g * flourPerGramDough * 1000;
      co2TotalMg += co2Mg;
      co2ProducedMg += co2Mg;

      const absorbRate = enzymeFactor(seg.tempC) > 0 ? Math.pow(ABSORPTION_Q10, (seg.tempC - 22) / 10) / ABSORPTION_TAU_H : 0;
      hydratedFrac += (1 - hydratedFrac) * (1 - Math.exp(-absorbRate * DT_H));

      activityTime += DT_H * gasTempFactor(seg.tempC);
      t += DT_H;

      const now = snapshot(seg.tempC);
      if (events.readyAt === null && now.gasIndex >= GAS_INDEX_READY && now.maturity >= MATURITY_MIN) {
        events.readyAt = Math.round(t * 100) / 100;
      }
      if (events.degradedAt === null && now.structure < STRUCTURE_DEGRADED) {
        events.degradedAt = Math.round(t * 100) / 100;
      }
      if (events.overfermentedAt === null && now.gasIndex > GAS_INDEX_OVER) {
        events.overfermentedAt = Math.round(t * 100) / 100;
      }
    }
  }

  const lastTemp = spec.schedule[spec.schedule.length - 1]?.tempC ?? firstTemp;
  const final = snapshot(lastTemp);
  points.push(final);

  return {
    points,
    events,
    final,
    totalHours: Math.round(t * 100) / 100,
    prefermentStates: prefStates.map(p => ({
      kind: p.spec.kind,
      maturity: p.state.maturity,
      yeastMultiplier: p.state.yeastPct / Math.max(1e-9, p.initialYeastPct),
      sugarPct: p.state.sugarPct,
    })),
  };
}

// ---------------------------------------------------------------------------
// Inverse problem: yeast for a schedule
// ---------------------------------------------------------------------------

export const YEAST_FRESH_MIN_PCT = 0.01;
export const YEAST_FRESH_MAX_PCT = 5;

/**
 * Fresh-yeast % (of total flour) that brings the dough to the target gas index
 * exactly at the end of the schedule. Returns null if even the max dose is not enough.
 */
export function solveYeastFreshPct(spec: Omit<DoughSpec, 'yeastFreshPct'>, target = GAS_INDEX_TARGET): number | null {
  const gasAt = (y: number) => simulateDough({ ...spec, yeastFreshPct: y }).final.gasIndex;
  if (gasAt(YEAST_FRESH_MAX_PCT) < target) return null;
  if (gasAt(YEAST_FRESH_MIN_PCT) >= target) return YEAST_FRESH_MIN_PCT;
  // Gas index rises monotonically with dose → bisection on log scale.
  let lo = Math.log(YEAST_FRESH_MIN_PCT);
  let hi = Math.log(YEAST_FRESH_MAX_PCT);
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (gasAt(Math.exp(mid)) < target) lo = mid;
    else hi = mid;
  }
  return Math.round(Math.exp(hi) * 1000) / 1000;
}

/** Standard pizza schedule: bulk at RT → (optional) fridge → ball proof at RT. */
export function buildSchedule(opts: {
  rtBeforeHours: number;
  fridgeHours: number;
  rtAfterHours: number;
  roomTempC: number;
  fridgeTempC: number;
}): ScheduleSegment[] {
  const segs: ScheduleSegment[] = [];
  if (opts.rtBeforeHours > 0) segs.push({ hours: opts.rtBeforeHours, tempC: opts.roomTempC, kind: 'room' });
  if (opts.fridgeHours > 0) segs.push({ hours: opts.fridgeHours, tempC: opts.fridgeTempC, kind: 'fridge', degas: segs.length > 0 });
  if (opts.rtAfterHours > 0) segs.push({ hours: opts.rtAfterHours, tempC: opts.roomTempC, kind: 'room', degas: segs.length > 0 && opts.fridgeHours === 0 });
  return segs;
}

/**
 * Leftover dough: how many more hours it can stay at `holdTempC` before the gluten
 * degrades or it over-ferments. Returns null if it outlasts `maxHours`.
 */
export function remainingLifeHours(spec: DoughSpec, holdTempC: number, maxHours = 168): number | null {
  const elapsed = spec.schedule.reduce((s, seg) => s + seg.hours, 0);
  const already = simulateDough(spec);
  if (already.final.structure < STRUCTURE_DEGRADED || already.final.gasIndex > GAS_INDEX_OVER) return 0;
  const extended = simulateDough({
    ...spec,
    schedule: [...spec.schedule, { hours: maxHours, tempC: holdTempC, kind: holdTempC <= 10 ? 'fridge' : 'room' }],
  });
  const ends = [extended.events.degradedAt, extended.events.overfermentedAt].filter((v): v is number => v !== null);
  if (ends.length === 0) return null;
  return Math.max(0, Math.round((Math.min(...ends) - elapsed) * 10) / 10);
}
