import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SaucesPage from '@/app/sauces/page';
import { LocaleProvider } from '@/context/locale-context';
import { ThemeProvider } from '@/components/theme-provider';

vi.mock('next/navigation', () => ({
  usePathname: () => '/sauces',
}));

describe('SaucesPage Component', () => {
  beforeEach(() => {
    // API offline: the page falls back to the preset sauces.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  });

  it('lists the preset sauces and filters them by base', async () => {
    render(
      <ThemeProvider attribute="class">
        <LocaleProvider>
          <SaucesPage />
        </LocaleProvider>
      </ThemeProvider>
    );

    expect(await screen.findByText('Neapolská rajčatová omáčka (Pomodoro crudo)')).toBeInTheDocument();
    expect(screen.getByText('Sicilská omáčka na sfincione')).toBeInTheDocument();
    expect(screen.getByText('Vodka omáčka')).toBeInTheDocument();
    expect(screen.getByText('Dýňový krém s máslem a šalvějí')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Smetanové' }));
    expect(await screen.findByText('Vodka omáčka')).toBeInTheDocument();
    expect(screen.queryByText('Sicilská omáčka na sfincione')).not.toBeInTheDocument();
  });

  it('shows ingredients and steps when a sauce is opened', async () => {
    render(
      <ThemeProvider attribute="class">
        <LocaleProvider>
          <SaucesPage />
        </LocaleProvider>
      </ThemeProvider>
    );

    fireEvent.click(await screen.findByText('Dýňový krém s máslem a šalvějí'));
    expect(screen.getByText('Dýně Hokkaido se slupkou, na měsíčky')).toBeInTheDocument();
    expect(screen.getByText('Smetana ke šlehání 33 %')).toBeInTheDocument();
  });
});
