'use client';

import * as React from 'react';
import { useAppLocale } from '@/context/locale-context';
import { calculateDough, YEAST_RATIOS } from '@/domain/calculator';
import {
  ABSORPTION_PL_SLOPE,
  AMYLASE_SUGAR_PCT_PER_H,
  CO2_G_PER_G_YEAST_PER_H_27C,
  CO2_PER_GLUCOSE,
  co2MlPerMg,
  co2SolubilityFactor,
  ctmi,
  DOUGH_INITIAL_SPECIFIC_VOLUME,
  ENTRAINED_AIR_FRACTION,
  ENZYME_Q10,
  FLOUR_FREE_SUGAR_PCT,
  flourToleranceHours,
  GAS_INDEX_READY,
  GAS_INDEX_TARGET,
  gasTempFactor,
  HP_KC_G_PER_ATM_PER_G,
  HP_RATE_UG_PER_S_PER_G_DOUGH,
  INDUCTION_TAU_H,
  MATURITY_MIN,
  STRUCTURE_DEGRADED,
  YEAST_CAPACITY_PCT,
  YEAST_MU_OPT_DOUGH,
  YEAST_MU_OPT_MEDIUM,
  YEAST_T_MAX_C,
  YEAST_T_MIN_C,
  YEAST_T_OPT_C,
} from '@/domain/fermentation-model';

const SECTIONS = ['bakers', 'yeast', 'chemistry', 'gas', 'temperature', 'flour', 'maturity', 'model', 'sources'] as const;
type SectionId = (typeof SECTIONS)[number];

const SOURCES = [
  { id: 'hp1976', url: 'https://www.cerealsgrains.org/publications/cc/backissues/1976/Documents/chem53_338.pdf' },
  { id: 'oyeyinka2025', url: 'https://doi.org/10.1080/15428052.2023.2191874' },
  { id: 'hruskova2003', url: 'https://www.agriculturejournals.cz/pdfs/cjf/2003/01/04.pdf' },
  { id: 'best2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10178751/' },
  { id: 'salvado2011', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3067424/' },
  { id: 'rosso1993', url: 'https://doi.org/10.1006/jtbi.1993.1099' },
  { id: 'hamelman', url: null },
  { id: 'jayarr', url: 'https://jayarrbread.com/blog/fermentation-science-bread/' },
  { id: 'jago1911', url: 'https://catalog.hathitrust.org/Record/100206173' },
  { id: 'millCaputo', url: 'https://www.mulinocaputo.it/en/products/' },
  { id: 'mill5Stagioni', url: 'https://www.delvinohoreca.it/share/uploads_marchi/9c8d2-le5stagioni_catalogo-1-2020_x_ita_eng-x_low-1-.pdf' },
  { id: 'millPerteghella', url: 'https://www.perteghellashop.it/prodotto/corona-manitoba/' },
  { id: 'millPerner', url: 'https://eshop.pernerka.cz/psenicna-hladka-extra-silna-mouka/' },
  { id: 'millGoodMills', url: 'https://www.babiccinavolba.cz/silna-mouka/' },
] as const satisfies ReadonlyArray<{ id: string; url: string | null }>;

const fmt = (n: number, digits = 2) => (Math.round(n * 10 ** digits) / 10 ** digits).toString();

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <pre className="px-3 py-2.5 rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)] font-mono text-xs sm:text-[13px] text-[var(--color-text-main)] whitespace-pre-wrap break-words">
      {children}
    </pre>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">{children}</p>;
}

function Example({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pl-3 border-l-2 border-[var(--color-primary)] space-y-1">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">{title}</div>
      <div className="text-sm text-[var(--color-text-main)] space-y-1">{children}</div>
    </div>
  );
}

export default function BakeMathPage() {
  const { t } = useAppLocale();
  const [open, setOpen] = React.useState<SectionId>('bakers');
  const s = (id: SectionId, key: string, params?: Record<string, string | number>) => t(`bakemath.${id}.${key}`, params);

  // Worked examples, computed from the same constants the app uses.
  const bakers = calculateDough({
    pizzasCount: 4, ballWeightGrams: 260, hydrationPercentage: 60, yeastType: 'fresh', yeastPercentage: 0.2, saltPercentage: 2.8,
  });
  const ratePerGDough = 0.02 * CO2_G_PER_G_YEAST_PER_H_27C * (100 / 164) * 1000; // mg/g/h at 2 % yeast
  const mlPerMg27 = co2MlPerMg(27);
  const gasRateMl = ratePerGDough * mlPerMg27;
  const dissolvedMl = HP_KC_G_PER_ATM_PER_G * 1000 * mlPerMg27;
  const doublingH = (dissolvedMl + DOUGH_INITIAL_SPECIFIC_VOLUME) / gasRateMl;
  const glucosePerMlCo2 = 1 / mlPerMg27 / CO2_PER_GLUCOSE;
  const tempRows = [4, 10, 18, 22, 27, 32, 38];

  const nav = (
    <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
      {SECTIONS.map(id => (
        <button
          key={id}
          type="button"
          onClick={() => setOpen(id)}
          className={`text-left whitespace-nowrap px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            open === id
              ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          {s(id, 'title')}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-[var(--color-border)]">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">
          {t('bakemath.title')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-0.5">{t('bakemath.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 lg:sticky lg:top-6">{nav}</aside>
        <article className="lg:col-span-9 max-w-3xl p-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-4">
          <h2 className="text-xl font-extrabold font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">{s(open, 'title')}</h2>

          {open === 'bakers' && (
            <>
              <P>{s('bakers', 'p1')}</P>
              <Formula>{`flour = total dough / (1 + (H + S + Y + O + Su) / 100)
ingredient = flour × percentage / 100`}</Formula>
              <P>{s('bakers', 'p2')}</P>
              <Example title={t('bakemath.example')}>
                <p>{s('bakers', 'ex', {
                  flour: bakers.ingredients.flourGrams, water: bakers.ingredients.waterGrams,
                  salt: bakers.ingredients.saltGrams, yeast: bakers.ingredients.yeastGrams,
                })}</p>
              </Example>
            </>
          )}

          {open === 'yeast' && (
            <>
              <P>{s('yeast', 'p1')}</P>
              <Formula>{`fresh : active dry : instant dry = 1 : ${YEAST_RATIOS.active_dry} : ${YEAST_RATIOS.instant_dry}`}</Formula>
              <P>{s('yeast', 'p2')}</P>
              <P>{s('yeast', 'p3')}</P>
            </>
          )}

          {open === 'chemistry' && (
            <>
              <P>{s('chemistry', 'p1')}</P>
              <Formula>{`C6H12O6  →  2 C2H5OH + 2 CO2
180.16 g →  92.14 g  + 88.02 g        (${fmt(CO2_PER_GLUCOSE, 3)} g CO2 per g glucose)`}</Formula>
              <P>{s('chemistry', 'p2', { free: FLOUR_FREE_SUGAR_PCT, amylase: AMYLASE_SUGAR_PCT_PER_H })}</P>
              <P>{s('chemistry', 'p3')}</P>
              <Example title={t('bakemath.example')}>
                <p>{s('chemistry', 'ex', { glucose: fmt(glucosePerMlCo2, 2) })}</p>
              </Example>
            </>
          )}

          {open === 'gas' && (
            <>
              <P>{s('gas', 'p1', { rate: HP_RATE_UG_PER_S_PER_G_DOUGH })}</P>
              <Formula>{`m_c = P_c · (V − V_d + V_c) · M_c / (R · T)          (HP eq. 4)
m''_c = k_c · P_c ,  k_c = ${HP_KC_G_PER_ATM_PER_G * 1000} mg/atm per g dough   (Henry's law, 27 °C)
V_c = k_c · R · T / M_c = 0.81 mL/g`}</Formula>
              <P>{s('gas', 'p2')}</P>
              <Formula>{`V = m · R · T / (M · P)   →   1 mg CO2 at 27 °C, 1 atm = ${fmt(mlPerMg27, 3)} mL`}</Formula>
              <Example title={t('bakemath.example')}>
                <p>{s('gas', 'ex1', { rate: fmt(ratePerGDough, 2), ml: fmt(gasRateMl, 2) })}</p>
                <p>{s('gas', 'ex2', { dissolved: fmt(dissolvedMl, 2), v0: fmt(DOUGH_INITIAL_SPECIFIC_VOLUME, 2), hours: fmt(doublingH, 1), tau: Math.round(INDUCTION_TAU_H * 60) })}</p>
              </Example>
              <P>{s('gas', 'p3', { factor: fmt(co2SolubilityFactor(4), 1) })}</P>
            </>
          )}

          {open === 'temperature' && (
            <>
              <P>{s('temperature', 'p1')}</P>
              <Formula>{`gas activity f(T) = 3^((T − 27) / 9)        (T ≤ 35 °C, Hamelman)
growth μ(T) = μ_opt · CTMI(T; T_min ${YEAST_T_MIN_C}, T_opt ${YEAST_T_OPT_C}, T_max ${YEAST_T_MAX_C})`}</Formula>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="text-[var(--color-text-muted)] text-left">
                      <th className="py-1 pr-3">T (°C)</th>
                      <th className="py-1 pr-3">{s('temperature', 'colGas')}</th>
                      <th className="py-1">{s('temperature', 'colGrowth')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tempRows.map(temp => (
                      <tr key={temp} className="border-t border-[var(--color-border)] text-[var(--color-text-main)]">
                        <td className="py-1 pr-3">{temp}</td>
                        <td className="py-1 pr-3">{fmt(gasTempFactor(temp), 2)}×</td>
                        <td className="py-1">{fmt(YEAST_MU_OPT_DOUGH * ctmi(temp), 3)} h⁻¹</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <P>{s('temperature', 'p2', { medium: YEAST_MU_OPT_MEDIUM, dough: YEAST_MU_OPT_DOUGH })}</P>
              <P>{s('temperature', 'p3')}</P>
            </>
          )}

          {open === 'flour' && (
            <>
              <P>{s('flour', 'p1')}</P>
              <P>{s('flour', 'p2')}</P>
              <Formula>{`absorption ≈ max hydration + ${ABSORPTION_PL_SLOPE} × (P/L − 0.55)`}</Formula>
              <P>{s('flour', 'p3')}</P>
              <P>{s('flour', 'p4')}</P>
              <P>{s('flour', 'p5')}</P>
            </>
          )}

          {open === 'maturity' && (
            <>
              <P>{s('maturity', 'p1')}</P>
              <Formula>{`tolerance(W) = 5 h · e^((W − 180) / 88)            at 22 °C
maturity M = ∫ ${ENZYME_Q10}^((T − 22)/10) · h(H) dt / tolerance(W)
structure S = 1 / (1 + (M / 1.15)^6)`}</Formula>
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                {[180, 220, 260, 300, 330, 380].map(w => (
                  <span key={w} className="px-2 py-1 rounded bg-[var(--color-surface-subtle)] border border-[var(--color-border)]">
                    W {w}: {fmt(flourToleranceHours(w), 1)} h
                  </span>
                ))}
              </div>
              <P>{s('maturity', 'p2', { min: MATURITY_MIN * 100, degraded: STRUCTURE_DEGRADED * 100 })}</P>
              <P>{s('maturity', 'p3')}</P>
            </>
          )}

          {open === 'model' && (
            <>
              <P>{s('model', 'p1')}</P>
              <P>{s('model', 'p2', { ready: GAS_INDEX_READY, target: GAS_INDEX_TARGET })}</P>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[var(--color-text-muted)]">
                      <th className="py-1 pr-3">{s('model', 'colParam')}</th>
                      <th className="py-1 pr-3">{s('model', 'colValue')}</th>
                      <th className="py-1">{s('model', 'colSource')}</th>
                    </tr>
                  </thead>
                  <tbody className="text-[var(--color-text-main)]">
                    {[
                      ['co2Rate', `${HP_RATE_UG_PER_S_PER_G_DOUGH} µg/s/g`, 'measured'],
                      ['kc', `${HP_KC_G_PER_ATM_PER_G * 1000} mg/atm/g`, 'measured'],
                      ['air', `${ENTRAINED_AIR_FRACTION * 100} %`, 'calibrated'],
                      ['gasTemp', '×3 / 9 °C', 'rule'],
                      ['cardinal', `${YEAST_T_MIN_C} / ${YEAST_T_OPT_C} / ${YEAST_T_MAX_C} °C`, 'measured'],
                      ['muDough', `${YEAST_MU_OPT_DOUGH} h⁻¹`, 'calibrated'],
                      ['yeastCap', `${YEAST_CAPACITY_PCT} %`, 'calibrated'],
                      ['sugar', `${FLOUR_FREE_SUGAR_PCT} % + ${AMYLASE_SUGAR_PCT_PER_H} %/h`, 'calibrated'],
                      ['tolerance', '5 h · e^((W−180)/88)', 'calibrated'],
                      ['enzymeQ10', `${ENZYME_Q10}`, 'rule'],
                      ['plAbsorption', `${ABSORPTION_PL_SLOPE} %/unit`, 'calibrated'],
                    ].map(([param, value, kind]) => (
                      <tr key={param} className="border-t border-[var(--color-border)]">
                        <td className="py-1.5 pr-3">{s('model', `params.${param}`)}</td>
                        <td className="py-1.5 pr-3 font-mono">{value}</td>
                        <td className="py-1.5 text-[var(--color-text-muted)]">{s('model', `kinds.${kind}`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <P>{s('model', 'p3')}</P>
            </>
          )}

          {open === 'sources' && (
            <ol className="list-decimal pl-5 space-y-2 text-sm text-[var(--color-text-muted)]">
              {SOURCES.map(src => (
                <li key={src.id}>
                  {src.url ? (
                    <a href={src.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--color-text-main)] underline decoration-[var(--color-border-hover)] hover:decoration-[var(--color-primary)]">
                      {s('sources', `items.${src.id}.title`)}
                    </a>
                  ) : (
                    <span className="font-semibold text-[var(--color-text-main)]">{s('sources', `items.${src.id}.title`)}</span>
                  )}
                  <span className="block">{s('sources', `items.${src.id}.use`)}</span>
                </li>
              ))}
            </ol>
          )}
        </article>
      </div>
    </div>
  );
}
