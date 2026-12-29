'use client';

import * as React from 'react';
import { useAppLocale } from '@/context/locale-context';
import { useSettings } from '@/context/settings-context';
import { FlourItem, PRESET_FLOURS, resolvePresetFlourId } from '@/types/flour';
import { fetchFlours } from '@/services/flour-service';
import { YEAST_RATIOS } from '@/domain/calculator';
import { flourToProfile, PlannerYeastType } from '@/domain/bake-planner';
import {
  buildSchedule,
  DoughSpec,
  GAS_INDEX_READY,
  ModelResult,
  PrefermentSpec,
  simulateDough,
  solveYeastFreshPct,
  STRUCTURE_DEGRADED,
} from '@/domain/fermentation-model';
import { LineChart, ChartSeries, ChartBand, ChartMarker } from '@/components/line-chart';
import { NumberField, SectionCard, Segmented, SelectField, Stat } from '@/components/lab-fields';

type LabMethod = 'direct' | 'biga' | 'poolish' | 'both';

interface Scenario {
  id: 'A' | 'B' | 'C';
  enabled: boolean;
  flourId: number;
  hydration: number;
  yeastType: PlannerYeastType;
  /** Final-mix yeast in the chosen yeast type, % of total flour. */
  yeastPct: number;
  method: LabMethod;
  bigaPct: number;
  bigaHydration: number;
  bigaHours: number;
  bigaTemp: number;
  bigaYeastPct: number;
  poolishPct: number;
  poolishHours: number;
  poolishTemp: number;
  poolishYeastPct: number;
  rtBefore: number;
  fridge: number;
  rtAfter: number;
  roomTemp: number;
  fridgeTemp: number;
}

const COLORS = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)'];

const DEFAULT_SCENARIOS: Scenario[] = [
  {
    id: 'A', enabled: true, flourId: 5, hydration: 60, yeastType: 'fresh', yeastPct: 0.5, method: 'direct',
    bigaPct: 50, bigaHydration: 50, bigaHours: 18, bigaTemp: 18, bigaYeastPct: 1,
    poolishPct: 30, poolishHours: 14, poolishTemp: 20, poolishYeastPct: 0.2,
    rtBefore: 2, fridge: 0, rtAfter: 6, roomTemp: 21, fridgeTemp: 4,
  },
  {
    id: 'B', enabled: true, flourId: 9, hydration: 68, yeastType: 'fresh', yeastPct: 0.1, method: 'biga',
    bigaPct: 50, bigaHydration: 50, bigaHours: 18, bigaTemp: 18, bigaYeastPct: 1,
    poolishPct: 30, poolishHours: 14, poolishTemp: 20, poolishYeastPct: 0.2,
    rtBefore: 1, fridge: 0, rtAfter: 4, roomTemp: 21, fridgeTemp: 4,
  },
  {
    id: 'C', enabled: false, flourId: 7, hydration: 65, yeastType: 'instant_dry', yeastPct: 0.15, method: 'direct',
    bigaPct: 50, bigaHydration: 50, bigaHours: 18, bigaTemp: 18, bigaYeastPct: 1,
    poolishPct: 30, poolishHours: 14, poolishTemp: 20, poolishYeastPct: 0.2,
    rtBefore: 2, fridge: 24, rtAfter: 4, roomTemp: 21, fridgeTemp: 4,
  },
];

function toSpec(s: Scenario, flour: FlourItem): Omit<DoughSpec, 'yeastFreshPct'> & { yeastFreshPct: number } {
  const ratio = YEAST_RATIOS[s.yeastType];
  const preferments: PrefermentSpec[] = [];
  if (s.method === 'biga' || s.method === 'both') {
    preferments.push({
      kind: 'biga', flourPct: s.bigaPct, hydrationPct: s.bigaHydration,
      yeastFreshPct: s.bigaYeastPct / ratio, hours: s.bigaHours, tempC: s.bigaTemp,
    });
  }
  if (s.method === 'poolish' || s.method === 'both') {
    preferments.push({
      kind: 'poolish', flourPct: s.poolishPct, hydrationPct: 100,
      yeastFreshPct: s.poolishYeastPct / ratio, hours: s.poolishHours, tempC: s.poolishTemp,
    });
  }
  return {
    flour: flourToProfile(flour),
    hydrationPct: s.hydration,
    yeastFreshPct: s.yeastPct / ratio,
    preferments,
    schedule: buildSchedule({
      rtBeforeHours: s.rtBefore, fridgeHours: s.fridge, rtAfterHours: s.rtAfter,
      roomTempC: s.roomTemp, fridgeTempC: s.fridgeTemp,
    }),
  };
}

export default function BakeLabPage() {
  const { t, locale } = useAppLocale();
  const { formatTemp } = useSettings();
  const [flours, setFlours] = React.useState<FlourItem[]>(PRESET_FLOURS);
  const [scenarios, setScenarios] = React.useState<Scenario[]>(DEFAULT_SCENARIOS);
  const floursLoaded = React.useRef(false);
  const [activeId, setActiveId] = React.useState<Scenario['id']>('A');

  React.useEffect(() => {
    fetchFlours(undefined, undefined, locale).then(data => {
      if (!data || data.length === 0) return;
      setFlours(data);
      if (floursLoaded.current) return;
      floursLoaded.current = true;
      // Until now the scenarios held ids from PRESET_FLOURS
      setScenarios(prev => prev.map(s => ({ ...s, flourId: resolvePresetFlourId(s.flourId, data) ?? s.flourId })));
    });
  }, [locale]);

  const labFlours = React.useMemo(
    () => flours.filter(f => f.showInCalculator !== false && !f.isGlutenFree && typeof f.wIndex === 'number'),
    [flours]
  );
  const flourFor = React.useCallback(
    (id: number) => labFlours.find(f => f.id === id) ?? labFlours[0] ?? PRESET_FLOURS[4],
    [labFlours]
  );

  const active = scenarios.find(s => s.id === activeId)!;
  const update = (patch: Partial<Scenario>) =>
    setScenarios(prev => prev.map(s => (s.id === activeId ? { ...s, ...patch } : s)));

  const results = React.useMemo(
    () =>
      scenarios.map(s => {
        if (!s.enabled) return null;
        const flour = flourFor(s.flourId);
        return { scenario: s, flour, result: simulateDough(toSpec(s, flour)) as ModelResult };
      }),
    [scenarios, flourFor]
  );

  const autoYeast = () => {
    const flour = flourFor(active.flourId);
    const fresh = solveYeastFreshPct(toSpec(active, flour));
    if (fresh !== null) update({ yeastPct: Math.round(fresh * YEAST_RATIOS[active.yeastType] * 1000) / 1000 });
  };

  const scenarioLabel = (s: Scenario) => `${t('bakelab.scenario')} ${s.id}`;
  const shown = results.filter((r): r is NonNullable<typeof r> => r !== null);

  const seriesOf = (pick: (p: ModelResult['points'][number]) => number): ChartSeries[] =>
    shown.map(r => ({
      id: r.scenario.id,
      label: scenarioLabel(r.scenario),
      color: COLORS[['A', 'B', 'C'].indexOf(r.scenario.id)],
      points: r.result.points.map(p => ({ x: p.t, y: pick(p) })),
    }));

  // Fridge bands and event markers of the scenario being edited.
  const activeResult = shown.find(r => r.scenario.id === activeId);
  const bands: ChartBand[] = [];
  const markers: ChartMarker[] = [];
  if (activeResult) {
    let at = 0;
    for (const seg of toSpec(activeResult.scenario, activeResult.flour).schedule) {
      if (seg.kind === 'fridge') bands.push({ from: at, to: at + seg.hours, label: t('bakelab.fridge') });
      at += seg.hours;
    }
    const color = COLORS[['A', 'B', 'C'].indexOf(activeId)];
    if (activeResult.result.events.readyAt !== null) markers.push({ x: activeResult.result.events.readyAt, label: t('bakelab.ready'), color });
    if (activeResult.result.events.degradedAt !== null) markers.push({ x: activeResult.result.events.degradedAt, label: t('bakelab.degraded'), color: 'var(--color-primary)' });
  }

  const hours = (h: number | null) => (h === null ? '-' : `${h} h`);

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-[var(--color-border)]">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">
          {t('bakelab.title')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-0.5">{t('bakelab.subtitle')}</p>
        <p className="text-[11px] text-[var(--color-text-subtle)] mt-1">{t('common.modelDisclaimer')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            {scenarios.map((s, i) => (
              <div key={s.id} className="flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-l-xl border text-xs font-semibold cursor-pointer ${
                    activeId === s.id
                      ? 'bg-[var(--color-surface-subtle)] border-[var(--color-primary)] text-[var(--color-text-main)]'
                      : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i], opacity: s.enabled ? 1 : 0.3 }} />
                  {scenarioLabel(s)}
                </button>
                <label className="px-2 py-1.5 rounded-r-xl border border-l-0 border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer" title={t('bakelab.showOnChart')}>
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={e => setScenarios(prev => prev.map(x => (x.id === s.id ? { ...x, enabled: e.target.checked } : x)))}
                    className="accent-[var(--color-primary)] align-middle"
                    aria-label={`${t('bakelab.showOnChart')} ${s.id}`}
                  />
                </label>
              </div>
            ))}
          </div>

          <SectionCard title={`01 • ${t('bakelab.flourAndWater')}`}>
            <SelectField
              label={t('calculator.flourSelect')}
              value={active.flourId}
              onChange={v => {
                const f = flourFor(v);
                update({ flourId: v, hydration: Math.round((f.minHydration + f.maxHydration) / 2) });
              }}
              options={labFlours.map(f => ({ value: f.id, label: `${f.name} (W ${f.wIndex})` }))}
            />
            <NumberField
              label={t('calculator.hydration')}
              hint={`${t('calculator.idealHydration')}: ${flourFor(active.flourId).minHydration}–${flourFor(active.flourId).maxHydration} %`}
              value={active.hydration} onChange={v => update({ hydration: v })} unit="%" min={45} max={95}
            />
          </SectionCard>

          <SectionCard title={`02 • ${t('calculator.method')}`}>
            <Segmented<LabMethod>
              value={active.method}
              onChange={v => update({ method: v })}
              options={[
                { value: 'direct', label: t('calculator.methods.direct') },
                { value: 'biga', label: t('calculator.methods.biga') },
                { value: 'poolish', label: t('calculator.methods.poolish') },
                { value: 'both', label: t('bakelab.bigaPlusPoolish') },
              ]}
            />
            {(active.method === 'biga' || active.method === 'both') && (
              <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">{t('calculator.methods.biga')}</span>
                <NumberField label={t('bakelab.shareOfFlour')} value={active.bigaPct} onChange={v => update({ bigaPct: Math.min(v, 100 - (active.method === 'both' ? active.poolishPct : 0)) })} unit="%" min={5} max={100} step={5} />
                <NumberField label={t('calculator.bigaHydration')} value={active.bigaHydration} onChange={v => update({ bigaHydration: v })} unit="%" min={40} max={65} />
                <NumberField label={t('bakelab.prefermentYeast')} value={active.bigaYeastPct} onChange={v => update({ bigaYeastPct: v })} unit="%" min={0.01} max={3} step={0.05} />
                <NumberField label={t('bakelab.prefermentHours')} value={active.bigaHours} onChange={v => update({ bigaHours: v })} unit="h" min={1} max={72} />
                <NumberField label={t('bakelab.prefermentTemp')} value={active.bigaTemp} onChange={v => update({ bigaTemp: v })} unit="°C" min={2} max={30} />
              </div>
            )}
            {(active.method === 'poolish' || active.method === 'both') && (
              <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">{t('calculator.methods.poolish')}</span>
                <NumberField label={t('bakelab.shareOfFlour')} value={active.poolishPct} onChange={v => update({ poolishPct: Math.min(v, 100 - (active.method === 'both' ? active.bigaPct : 0)) })} unit="%" min={5} max={100} step={5} />
                <NumberField label={t('bakelab.prefermentYeast')} value={active.poolishYeastPct} onChange={v => update({ poolishYeastPct: v })} unit="%" min={0.01} max={3} step={0.05} />
                <NumberField label={t('bakelab.prefermentHours')} value={active.poolishHours} onChange={v => update({ poolishHours: v })} unit="h" min={1} max={72} />
                <NumberField label={t('bakelab.prefermentTemp')} value={active.poolishTemp} onChange={v => update({ poolishTemp: v })} unit="°C" min={2} max={30} />
              </div>
            )}
          </SectionCard>

          <SectionCard
            title={`03 • ${t('bakelab.yeastFinal')}`}
            aside={
              <button
                type="button"
                onClick={autoYeast}
                className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
              >
                {t('bakelab.autoYeast')}
              </button>
            }
          >
            <SelectField<PlannerYeastType>
              label={t('calculator.yeastType')}
              value={active.yeastType}
              onChange={v => update({ yeastType: v })}
              options={(['fresh', 'instant_dry', 'active_dry'] as const).map(y => ({ value: y, label: t(`calculator.yeastTypes.${y}`) }))}
            />
            <NumberField label={t('bakelab.yeastPct')} value={active.yeastPct} onChange={v => update({ yeastPct: v })} unit="%" min={0} max={5} step={0.01} />
          </SectionCard>

          <SectionCard title={`04 • ${t('bakelab.schedule')}`}>
            <NumberField label={t('bakelab.rtBefore')} value={active.rtBefore} onChange={v => update({ rtBefore: v })} unit="h" min={0} max={72} step={0.5} />
            <NumberField label={t('bakelab.fridgeHours')} value={active.fridge} onChange={v => update({ fridge: v })} unit="h" min={0} max={120} />
            <NumberField label={t('bakelab.rtAfter')} value={active.rtAfter} onChange={v => update({ rtAfter: v })} unit="h" min={0} max={48} step={0.5} />
            <NumberField label={t('calculator.tempRoom')} hint={formatTemp(active.roomTemp)} value={active.roomTemp} onChange={v => update({ roomTemp: v })} unit="°C" min={10} max={35} />
            <NumberField label={t('bakelab.fridgeTemp')} hint={formatTemp(active.fridgeTemp)} value={active.fridgeTemp} onChange={v => update({ fridgeTemp: v })} unit="°C" min={0} max={12} />
          </SectionCard>
        </div>

        {/* Charts & summary */}
        <div className="lg:col-span-7 space-y-4">
          <LineChart
            title={t('bakelab.charts.rise')}
            series={seriesOf(p => p.riseRatio)}
            xLabel={t('bakelab.hours')}
            yLabel={t('bakelab.charts.riseAxis')}
            yMin={1}
            formatY={y => `${y.toFixed(1)}×`}
            bands={bands}
            markers={markers}
          />
          <LineChart
            title={t('bakelab.charts.structure')}
            series={seriesOf(p => p.structure * 100)}
            xLabel={t('bakelab.hours')}
            yLabel={t('bakelab.charts.structureAxis')}
            yMin={0}
            yMax={100}
            formatY={y => `${Math.round(y)} %`}
            bands={bands}
            thresholdY={{ y: STRUCTURE_DEGRADED * 100, label: t('bakelab.degraded') }}
          />
          <LineChart
            title={t('bakelab.charts.water')}
            series={[
              ...seriesOf(p => p.absorbedPct),
              ...seriesOf(p => p.freeWaterPct).map(s => ({ ...s, id: `${s.id}-free`, label: `${s.label} · ${t('bakelab.freeWater')}`, dashed: true })),
            ]}
            xLabel={t('bakelab.hours')}
            yLabel={t('bakelab.charts.waterAxis')}
            yMin={0}
            formatY={y => `${Math.round(y)} %`}
            bands={bands}
          />
          <LineChart
            title={t('bakelab.charts.gas')}
            series={seriesOf(p => p.gasIndex)}
            xLabel={t('bakelab.hours')}
            yLabel={t('bakelab.charts.gasAxis')}
            yMin={0}
            formatY={y => y.toFixed(1)}
            bands={bands}
            thresholdY={{ y: GAS_INDEX_READY, label: t('bakelab.ready') }}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {shown.map(r => {
              const f = r.result.final;
              return (
                <div key={r.scenario.id} className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text-main)]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[['A', 'B', 'C'].indexOf(r.scenario.id)] }} />
                    {scenarioLabel(r.scenario)}
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)] truncate">{r.flour.name}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Stat label={t('bakelab.ready')} value={hours(r.result.events.readyAt)} tone={r.result.events.readyAt !== null ? 'ok' : 'warn'} />
                    <Stat label={t('bakelab.degraded')} value={hours(r.result.events.degradedAt)} tone={r.result.events.degradedAt !== null ? 'bad' : 'ok'} />
                    <Stat label={t('bakelab.structureEnd')} value={`${Math.round(f.structure * 100)} %`} tone={f.structure >= STRUCTURE_DEGRADED ? 'ok' : 'bad'} />
                    <Stat label={t('bakelab.maturityEnd')} value={`${Math.round(f.maturity * 100)} %`} />
                    <Stat label={t('bakelab.yeastGrowth')} value={`${f.yeastMultiplier.toFixed(1)}×`} />
                    <Stat label={t('bakelab.sugarLeft')} value={`${f.sugarPct.toFixed(1)} %`} />
                  </div>
                  {r.result.prefermentStates.map(p => (
                    <div key={p.kind} className="text-[11px] text-[var(--color-text-muted)]">
                      {t(`calculator.methods.${p.kind}`)}: {t('bakelab.prefermentArrives', { maturity: Math.round(p.maturity * 100), growth: p.yeastMultiplier.toFixed(1) })}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
