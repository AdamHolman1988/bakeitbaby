import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Sidebar } from '@/components/sidebar';
import { LocaleProvider } from '@/context/locale-context';
import { SettingsProvider } from '@/context/settings-context';
import { ThemeProvider } from '@/components/theme-provider';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('Sidebar Navigation', () => {
  it('renders navigation items in order: Calculator, Doughs, Recipes, Sauces, Flours, BakeMySchedule, BakeLab, BakeMath', () => {
    render(
      <ThemeProvider attribute="class">
        <LocaleProvider>
          <SettingsProvider>
            <Sidebar />
          </SettingsProvider>
        </LocaleProvider>
      </ThemeProvider>
    );

    const labels = within(screen.getByRole('navigation'))
      .getAllByRole('link').map(link => link.textContent?.trim()).filter(Boolean);
    expect(labels).toEqual([
      'Kalkulátor',
      'Těsta',
      'Recepty',
      'Omáčky',
      'Mouky',
      'BakeMySchedule',
      'BakeLab',
      'BakeMath',
    ]);
  });
});
