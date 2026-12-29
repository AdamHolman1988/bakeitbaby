import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CalculatorPage from '@/app/page';
import { LocaleProvider } from '@/context/locale-context';
import { SettingsProvider } from '@/context/settings-context';
import { PRESET_FLOURS, resolvePresetFlourId } from '@/types/flour';
import { calculateDough } from '@/domain/calculator';
import { planFlour } from '@/domain/bake-planner';

// The API numbers its flours in its own order
const apiFlours = [...PRESET_FLOURS].reverse().map((f, i) => ({ ...f, id: i + 1, recommendedForStyles: undefined }));
const apiId = (name: string) => apiFlours.find(f => f.name === name)!.id;

function renderCalculator() {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: apiFlours }) }));
  render(
    <LocaleProvider>
      <SettingsProvider>
        <CalculatorPage />
      </SettingsProvider>
    </LocaleProvider>
  );
  return screen.getByLabelText('Výběr mouky') as HTMLSelectElement;
}

describe('style presets with API flour ids', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });

  it('selects the intended flour for every style', async () => {
    const select = renderCalculator();
    await waitFor(() => expect(select.value).toBe(String(apiId('Caputo Pizzeria Tipo 00'))));
    for (const [button, flour] of [
      ['Contemporary', 'Caputo Nuvola Super (Super Cloud)'],
      ['New York', 'Caputo Cuoco / Chef Tipo 00'],
      ['Teglia', 'Caputo Manitoba Oro Tipo 0'],
      ['Bezlepková', 'Caputo Fioreglut (Gluten-Free)'],
      ['Neapol', 'Caputo Pizzeria Tipo 00'],
    ]) {
      fireEvent.click(screen.getAllByRole('button', { name: new RegExp(button) })[0]);
      expect(select.value, button).toBe(String(apiId(flour)));
      expect(screen.queryByRole('button', { name: /Babiččina volba/ })).toBeNull();
    }
  });

  it('keeps the flour passed in the URL', async () => {
    window.history.replaceState(null, '', `/?flourId=${apiId('Pernerka Hladká extra silná')}`);
    const select = renderCalculator();
    await waitFor(() => expect(select.value).toBe(String(apiId('Pernerka Hladká extra silná'))));
  });

  it('uses the same flour names as the API seed', () => {
    const seed = readFileSync(resolve(__dirname, '../../api/src/Command/SeedFloursCommand.php'), 'utf8');
    const names = [...seed.matchAll(/'name' => '([^']+)'/g)].map(m => m[1]);
    expect(names.length).toBeGreaterThan(10);
    expect(names.filter(n => !PRESET_FLOURS.some(f => f.name === n))).toEqual([]);
    expect(resolvePresetFlourId(5, apiFlours as typeof PRESET_FLOURS)).toBe(apiId('Caputo Pizzeria Tipo 00'));
  });
});

describe('wheat flour without a published W', () => {
  const pernerka = PRESET_FLOURS.find(f => f.name === 'Pernerka Hladká extra silná')!;

  it('is not treated as gluten-free by the calculator', () => {
    const input = {
      pizzasCount: 4, ballWeightGrams: 260, yeastType: 'fresh' as const, saltPercentage: 2.8, flourWIndex: pernerka.wIndex,
      flourHydrationRange: { min: pernerka.minHydration, max: pernerka.maxHydration },
    };
    const ok = calculateDough({ ...input, hydrationPercentage: 65 });
    expect(ok.fermentation.category).toBe('unknown');
    expect(ok.fermentation.warnings.map(w => w.key)).toEqual(['calculator.warnings.wUnknown']);
    const known = calculateDough({ ...input, flourWIndex: 310, hydrationPercentage: 65 });
    expect(ok.percentages.yeast).toBe(known.percentages.yeast);
    const wet = calculateDough({ ...input, hydrationPercentage: 90 });
    expect(wet.fermentation.warnings.map(w => w.key)).toContain('calculator.warnings.hydrationOutside');
  });

  it('gets a yeast dose but no suitability verdict in the plan', () => {
    const r = planFlour(pernerka, {
      rtBeforeHours: 2, fridgeHours: 24, rtAfterHours: 2, roomTempC: 22, fridgeTempC: 4, hydrationPct: null, yeastType: 'fresh',
    });
    expect(r.suitable).toBe(false);
    expect(r.reasons[0].key).toBe('bakemyschedule.reasons.noW');
    expect(r.yeastPct).toBeGreaterThan(0);
  });
});
