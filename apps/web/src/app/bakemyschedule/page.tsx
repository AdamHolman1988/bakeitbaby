'use client';

import * as React from 'react';
import Link from 'next/link';
import { Locale, useAppLocale } from '@/context/locale-context';
import { useSettings } from '@/context/settings-context';
import { FlourItem, PRESET_FLOURS, resolvePresetFlourId } from '@/types/flour';
import { fetchFlours } from '@/services/flour-service';
import { calculateDough, YEAST_RATIOS } from '@/domain/calculator';
import { addHours, flourToProfile, planFlours, PlannerYeastType, scheduleDates, toDateTimeLocal } from '@/domain/bake-planner';
import {
  buildSchedule,
  remainingLifeHours,
  simulateDough,
  STRUCTURE_DEGRADED,
} from '@/domain/fermentation-model';
import { LineChart } from '@/components/line-chart';
import { NumberField, SectionCard, Segmented, SelectField, Stat } from '@/components/lab-fields';

type Tab = 'plan' | 'leftovers';

const YEAST_OPTIONS = ['fresh', 'instant_dry', 'active_dry'] as const;

export default function BakeMySchedulePage() {
  const { t, locale } = useAppLocale();
  const { formatTemp, formatWeight } = useSettings();
  const [flours, setFlours] = React.useState<FlourItem[]>(PRESET_FLOURS);
  const [tab, setTab] = React.useState<Tab>('plan');

  React.useEffect(() => {
    fetchFlours(undefined, undefined, locale).then(data => {
      if (data && data.length > 0) setFlours(data);
    });
  }, [locale]);

  const myFlours = React.useMemo(() => flours.filter(f => f.showInCalculator !== false), [flours]);

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-[var(--color-border)] space-y-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">
            {t('bakemyschedule.title')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-0.5">{t('bakemyschedule.subtitle')}</p>
          <p className="text-[11px] text-[var(--color-text-subtle)] mt-1">{t('common.modelDisclaimer')}</p>
        </div>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'plan', label: t('bakemyschedule.tabs.plan') },
            { value: 'leftovers', label: t('bakemyschedule.tabs.leftovers') },
          ]}
        />
      </div>

      {tab === 'plan' ? (
        <Planner flours={myFlours} locale={locale} t={t} formatTemp={formatTemp} formatWeight={formatWeight} />
      ) : (
        <Leftovers flours={myFlours} t={t} formatTemp={formatTemp} />
      )}
    </div>
  );
}

type T = (path: string, params?: Record<string, string | number>) => string;

function Planner({
  flours,
  locale,
  t,
  formatTemp,
  formatWeight,
}: {
  flours: FlourItem[];
  locale: Locale;
  t: T;
  formatTemp: (c: number) => string;
  formatWeight: (g: number) => string;
}) {
  const [rtBefore, setRtBefore] = React.useState(2);
  const [fridge, setFridge] = React.useState(0);
  const [rtAfter, setRtAfter] = React.useState(0);
  const [roomTemp, setRoomTemp] = React.useState(22);
  const [fridgeTemp, setFridgeTemp] = React.useState(4);
  const [yeastType, setYeastType] = React.useState<PlannerYeastType>('instant_dry');
  const [autoHydration, setAutoHydration] = React.useState(true);
  const [hydration, setHydration] = React.useState(62);
  const [pizzasCount, setPizzasCount] = React.useState(4);
  const [ballWeight, setBallWeight] = React.useState(260);
  const [startAt, setStartAt] = React.useState('');

  // The page is prerendered, so "now" is only known once it runs in the browser.
  React.useEffect(() => {
    setStartAt(toDateTimeLocal(new Date()));
  }, []);

  const start = React.useMemo(() => {
    const date = new Date(startAt);
    return startAt === '' || Number.isNaN(date.getTime()) ? null : date;
  }, [startAt]);
  const dates = start && scheduleDates(start, { rtBeforeHours: rtBefore, fridgeHours: fridge, rtAfterHours: rtAfter });
  const hasTime = rtBefore + fridge + rtAfter > 0;
  const formatDate = React.useMemo(() => {
    const format = new Intl.DateTimeFormat(locale === 'cs' ? 'cs-CZ' : 'en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return (date: Date) => format.format(date);
  }, [locale]);

  const results = React.useMemo(
    () =>
      planFlours(flours, {
        rtBeforeHours: rtBefore,
        fridgeHours: fridge,
        rtAfterHours: rtAfter,
        roomTempC: roomTemp,
        fridgeTempC: fridgeTemp,
        hydrationPct: autoHydration ? null : hydration,
        yeastType,
      }),
    [flours, rtBefore, fridge, rtAfter, roomTemp, fridgeTemp, autoHydration, hydration, yeastType]
  );
  const suitable = results.filter(r => r.suitable);
  const unknownW = results.filter(r => !r.suitable && r.flour.wIndex === null && r.yeastPct !== null);
  const rejected = results.filter(r => !r.suitable && !unknownW.includes(r));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 space-y-4">
        <SectionCard title={`01 • ${t('bakemyschedule.timeAvailable')}`}>
          <NumberField label={t('bakelab.rtBefore')} value={rtBefore} onChange={setRtBefore} unit="h" min={0} max={48} step={0.5} />
          <NumberField label={t('bakelab.fridgeHours')} value={fridge} onChange={setFridge} unit="h" min={0} max={120} />
          <NumberField label={t('bakelab.rtAfter')} hint={t('bakemyschedule.rtAfterHint')} value={rtAfter} onChange={setRtAfter} unit="h" min={0} max={24} step={0.5} />
          <NumberField label={t('calculator.tempRoom')} hint={formatTemp(roomTemp)} value={roomTemp} onChange={setRoomTemp} unit="°C" min={10} max={35} />
          <NumberField label={t('bakelab.fridgeTemp')} hint={formatTemp(fridgeTemp)} value={fridgeTemp} onChange={setFridgeTemp} unit="°C" min={0} max={12} />
        </SectionCard>
        <SectionCard title={`02 • ${t('bakemyschedule.whatYouHave')}`}>
          <SelectField<PlannerYeastType>
            label={t('calculator.yeastType')}
            value={yeastType}
            onChange={setYeastType}
            options={YEAST_OPTIONS.map(y => ({ value: y, label: t(`calculator.yeastTypes.${y}`) }))}
          />
          <label className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[var(--color-text-main)]">{t('bakemyschedule.autoHydration')}</span>
            <input type="checkbox" checked={autoHydration} onChange={e => setAutoHydration(e.target.checked)} className="accent-[var(--color-primary)]" />
          </label>
          {!autoHydration && (
            <NumberField label={t('calculator.hydration')} value={hydration} onChange={setHydration} unit="%" min={50} max={90} />
          )}
          <NumberField label={t('calculator.pizzasCount')} value={pizzasCount} onChange={setPizzasCount} min={1} max={50} />
          <NumberField label={t('calculator.ballWeight')} value={ballWeight} onChange={setBallWeight} unit="g" min={100} max={600} step={5} />
        </SectionCard>
        <SectionCard
          title={`03 • ${t('bakemyschedule.whenYouStart')}`}
          aside={
            <button
              type="button"
              onClick={() => setStartAt(toDateTimeLocal(new Date()))}
              className="px-2 py-1 rounded-lg border border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-main)] cursor-pointer hover:bg-[var(--color-surface-hover)]"
            >
              {t('bakemyschedule.now')}
            </button>
          }
        >
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--color-text-main)] block">{t('bakemyschedule.startAt')}</span>
            <input
              type="datetime-local"
              value={startAt}
              onChange={e => setStartAt(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] font-mono font-bold text-xs text-[var(--color-text-main)] focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </label>
          {dates && hasTime && (
            <>
              {fridge > 0 && (
                <dl className="space-y-1 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--color-text-muted)]">{t('bakemyschedule.intoFridge')}</dt>
                    <dd className="font-mono text-[var(--color-text-main)] text-right">{formatDate(dates.intoFridge)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--color-text-muted)]">{t('bakemyschedule.outOfFridge')}</dt>
                    <dd className="font-mono text-[var(--color-text-main)] text-right">{formatDate(dates.outOfFridge)}</dd>
                  </div>
                </dl>
              )}
              <Stat label={t('bakemyschedule.readyToBake')} value={formatDate(dates.readyToBake)} tone="ok" />
            </>
          )}
          <p className="text-[11px] text-[var(--color-text-muted)]">{t('bakemyschedule.startHint')}</p>
        </SectionCard>
        <p className="text-[11px] text-[var(--color-text-subtle)]">{t('bakemyschedule.scopeNote')}</p>
      </div>

      <div className="lg:col-span-8 space-y-4">
        <div className="text-sm font-semibold text-[var(--color-text-main)]">
          {suitable.length > 0
            ? t('bakemyschedule.suitableCount', { count: suitable.length, total: results.length })
            : t('bakemyschedule.noneSuitable')}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {suitable.map(r => {
            const batch = calculateDough({
              pizzasCount,
              ballWeightGrams: ballWeight,
              hydrationPercentage: r.hydrationPct,
              yeastType,
              yeastPercentage: r.yeastFreshPct!,
              saltPercentage: 2.8,
            });
            return (
              <div key={r.flour.id} className="p-4 rounded-xl border border-[var(--color-secondary)]/40 bg-[var(--color-surface)] shadow-xs space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--color-text-main)] truncate">{r.flour.name}</div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">{r.flour.brand} · W {r.flour.wIndex}</div>
                  </div>
                  <Link
                    href={`/?flourId=${r.flour.id}`}
                    className="shrink-0 px-2 py-1 rounded-lg border border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]"
                  >
                    {t('bakemyschedule.openInCalculator')}
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Stat label={t(`calculator.yeastTypes.${yeastType}`).split(' (')[0]} value={`${r.yeastPct} %`} tone="ok" />
                  <Stat label={t('bakemyschedule.yeastGrams')} value={formatWeight(batch.ingredients.yeastGrams)} />
                  <Stat label={t('calculator.hydration')} value={`${r.hydrationPct} %`} />
                  <Stat label={t('bakelab.ready')} value={r.readyAt === null ? '-' : `${r.readyAt} h`} />
                  <Stat label={t('bakelab.structureEnd')} value={`${Math.round(r.final!.structure * 100)} %`} />
                  <Stat label={t('bakelab.maturityEnd')} value={`${Math.round(r.final!.maturity * 100)} %`} />
                </div>
                {start && r.readyAt !== null && (
                  <div className="text-[11px] text-[var(--color-text-muted)]">
                    {t('bakemyschedule.readyFrom')}{' '}
                    <span className="font-mono font-bold text-[var(--color-text-main)]">{formatDate(addHours(start, r.readyAt))}</span>
                  </div>
                )}
                <div className="text-[11px] font-mono text-[var(--color-text-muted)]">
                  {t('calculator.flour')} {formatWeight(batch.ingredients.flourGrams)} · {t('calculator.water')} {formatWeight(batch.ingredients.waterGrams)} · {t('calculator.salt')} {formatWeight(batch.ingredients.saltGrams)}
                </div>
              </div>
            );
          })}
        </div>

        {unknownW.length > 0 && (
          <SectionCard title={t('calculator.wUnknown')}>
            <ul className="space-y-1.5">
              {unknownW.map(r => (
                <li key={r.flour.id} className="text-xs">
                  <span className="font-semibold text-[var(--color-text-main)]">{r.flour.name}</span>
                  <span className="font-mono text-[var(--color-text-main)]">
                    {' '}· {t(`calculator.yeastTypes.${yeastType}`).split(' (')[0]} {r.yeastPct} % · {t('calculator.hydration')} {r.hydrationPct} %
                  </span>
                  <span className="block text-[var(--color-text-muted)]">{r.reasons.map(m => t(m.key, m.params)).join(' ')}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        )}

        {rejected.length > 0 && (
          <SectionCard title={t('bakemyschedule.notSuitable')}>
            <ul className="space-y-1.5">
              {rejected.map(r => (
                <li key={r.flour.id} className="text-xs">
                  <span>
                    <span className="font-semibold text-[var(--color-text-main)]">{r.flour.name}</span>
                    {r.flour.wIndex ? <span className="text-[var(--color-text-muted)]"> · W {r.flour.wIndex}</span> : null}
                    <span className="block text-[var(--color-text-muted)]">{r.reasons.map(m => t(m.key, m.params)).join(' ')}</span>
                  </span>
                </li>
              ))}
            </ul>
          </SectionCard>
        )}
      </div>
    </div>
  );
}

function Leftovers({ flours, t, formatTemp }: { flours: FlourItem[]; t: T; formatTemp: (c: number) => string }) {
  const usable = React.useMemo(() => flours.filter(f => !f.isGlutenFree && typeof f.wIndex === 'number'), [flours]);
  const [flourId, setFlourId] = React.useState<number | null>(null); // null = Caputo Pizzeria
  const flour = usable.find(f => f.id === (flourId ?? resolvePresetFlourId(5, usable))) ?? usable[0] ?? PRESET_FLOURS[4];
  const [hydration, setHydration] = React.useState(60);
  const [yeastType, setYeastType] = React.useState<PlannerYeastType>('fresh');
  const [yeastPct, setYeastPct] = React.useState(0.3);
  const [rtSoFar, setRtSoFar] = React.useState(6);
  const [fridgeSoFar, setFridgeSoFar] = React.useState(0);
  const [roomTemp, setRoomTemp] = React.useState(22);
  const [fridgeTemp, setFridgeTemp] = React.useState(4);

  const spec = React.useMemo(
    () => ({
      flour: flourToProfile(flour),
      hydrationPct: hydration,
      yeastFreshPct: yeastPct / YEAST_RATIOS[yeastType],
      schedule: buildSchedule({ rtBeforeHours: rtSoFar, fridgeHours: fridgeSoFar, rtAfterHours: 0, roomTempC: roomTemp, fridgeTempC: fridgeTemp }),
    }),
    [flour, hydration, yeastPct, yeastType, rtSoFar, fridgeSoFar, roomTemp, fridgeTemp]
  );

  const now = React.useMemo(() => simulateDough(spec).final, [spec]);
  const inFridge = React.useMemo(() => remainingLifeHours(spec, fridgeTemp), [spec, fridgeTemp]);
  const atRoom = React.useMemo(() => remainingLifeHours(spec, roomTemp), [spec, roomTemp]);
  const outlook = React.useMemo(() => {
    const elapsed = rtSoFar + fridgeSoFar;
    const horizon = Math.min(168, Math.max(24, (inFridge ?? 120) * 1.3));
    const ext = (temp: number) =>
      simulateDough({ ...spec, schedule: [...spec.schedule, { hours: horizon, tempC: temp, kind: temp <= 10 ? 'fridge' : 'room' }] })
        .points.filter(p => p.t >= elapsed)
        .map(p => ({ x: Math.round((p.t - elapsed) * 100) / 100, y: p.structure * 100 }));
    return [
      { id: 'fridge', label: `${t('bakelab.fridge')} ${formatTemp(fridgeTemp)}`, color: 'var(--color-chart-3)', points: ext(fridgeTemp) },
      { id: 'room', label: `${t('bakemyschedule.room')} ${formatTemp(roomTemp)}`, color: 'var(--color-chart-1)', points: ext(roomTemp) },
    ];
  }, [spec, rtSoFar, fridgeSoFar, inFridge, fridgeTemp, roomTemp, formatTemp, t]);

  const life = (h: number | null) => (h === null ? t('bakemyschedule.over7days') : h === 0 ? t('bakemyschedule.useNow') : `${h} h`);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 space-y-4">
        <SectionCard title={`01 • ${t('bakemyschedule.yourDough')}`}>
          <SelectField
            label={t('calculator.flourSelect')}
            value={flour.id}
            onChange={id => setFlourId(id)}
            options={usable.map(f => ({ value: f.id, label: `${f.name} (W ${f.wIndex})` }))}
          />
          <NumberField label={t('calculator.hydration')} value={hydration} onChange={setHydration} unit="%" min={45} max={95} />
          <SelectField<PlannerYeastType>
            label={t('calculator.yeastType')}
            value={yeastType}
            onChange={setYeastType}
            options={YEAST_OPTIONS.map(y => ({ value: y, label: t(`calculator.yeastTypes.${y}`) }))}
          />
          <NumberField label={t('bakelab.yeastPct')} value={yeastPct} onChange={setYeastPct} unit="%" min={0.01} max={5} step={0.01} />
        </SectionCard>
        <SectionCard title={`02 • ${t('bakemyschedule.historySoFar')}`}>
          <NumberField label={t('bakemyschedule.rtSoFar')} value={rtSoFar} onChange={setRtSoFar} unit="h" min={0} max={72} step={0.5} />
          <NumberField label={t('bakemyschedule.fridgeSoFar')} value={fridgeSoFar} onChange={setFridgeSoFar} unit="h" min={0} max={168} />
          <NumberField label={t('calculator.tempRoom')} value={roomTemp} onChange={setRoomTemp} unit="°C" min={10} max={35} />
          <NumberField label={t('bakelab.fridgeTemp')} value={fridgeTemp} onChange={setFridgeTemp} unit="°C" min={0} max={12} />
        </SectionCard>
      </div>
      <div className="lg:col-span-8 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Stat label={t('bakemyschedule.lifeInFridge')} value={life(inFridge)} tone={inFridge === 0 ? 'bad' : 'ok'} />
          <Stat label={t('bakemyschedule.lifeAtRoom')} value={life(atRoom)} tone={atRoom === 0 ? 'bad' : undefined} />
          <Stat label={t('bakelab.structureEnd')} value={`${Math.round(now.structure * 100)} %`} tone={now.structure >= STRUCTURE_DEGRADED ? 'ok' : 'bad'} />
          <Stat label={t('bakelab.charts.gasAxis')} value={now.gasIndex.toFixed(1)} />
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">{t('bakemyschedule.leftoversExplain')}</p>
        <LineChart
          title={t('bakemyschedule.outlook')}
          series={outlook}
          xLabel={t('bakemyschedule.hoursFromNow')}
          yLabel={t('bakelab.charts.structureAxis')}
          yMin={0}
          yMax={100}
          formatY={y => `${Math.round(y)} %`}
          thresholdY={{ y: STRUCTURE_DEGRADED * 100, label: t('bakelab.degraded') }}
        />
      </div>
    </div>
  );
}
