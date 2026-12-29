import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BakeMySchedulePage from '@/app/bakemyschedule/page';
import { LocaleProvider } from '@/context/locale-context';
import { SettingsProvider } from '@/context/settings-context';
import { scheduleDates, toDateTimeLocal } from '@/domain/bake-planner';

describe('scheduleDates', () => {
  it('adds each block of hours to the start', () => {
    const dates = scheduleDates(new Date(2026, 11, 28, 18, 30), { rtBeforeHours: 2.5, fridgeHours: 24, rtAfterHours: 3 });
    expect(toDateTimeLocal(dates.intoFridge)).toBe('2026-12-28T21:00');
    expect(toDateTimeLocal(dates.outOfFridge)).toBe('2026-12-29T21:00');
    expect(toDateTimeLocal(dates.readyToBake)).toBe('2026-12-30T00:00');
  });
});

describe('BakeMySchedule start date', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 18, 30) });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('defaults to now and recalculates the ready date', async () => {
    render(
      <LocaleProvider>
        <SettingsProvider>
          <BakeMySchedulePage />
        </SettingsProvider>
      </LocaleProvider>
    );
    const start = (await screen.findByLabelText('Začátek přípravy těsta')) as HTMLInputElement;
    expect(start.value).toBe('2026-12-28T18:30');

    const ready = () => screen.getByText('Připraveno k pečení').nextElementSibling!.textContent;
    expect(ready()).toMatch(/28.*2026.*20:30/); // default plan: 2 h at room temperature

    fireEvent.change(start, { target: { value: '2027-01-02T09:00' } });
    expect(ready()).toMatch(/2\..*2027.*11:00/);
    fireEvent.change(screen.getByLabelText(/^Lednice/), { target: { value: '24' } });
    expect(ready()).toMatch(/3\..*2027.*11:00/);

    fireEvent.change(start, { target: { value: '' } });
    expect(screen.queryByText('Připraveno k pečení')).toBeNull();
    fireEvent.click(screen.getByText('Teď'));
    expect(start.value).toBe('2026-12-28T18:30');
  });
});
