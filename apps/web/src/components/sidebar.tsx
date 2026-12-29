'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppLocale } from '@/context/locale-context';
import { Calculator, ChefHat, BookOpen, Soup, Wheat, FlaskConical, Timer, Sigma, Menu, X } from 'lucide-react';
import { HeaderControls } from '@/components/header-controls';

export function Sidebar() {
  const { t } = useAppLocale();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = [
    {
      href: '/',
      label: t('nav.calculator'),
      icon: Calculator,
      active: pathname === '/' || pathname === '/calculator',
    },
    {
      href: '/doughs',
      label: t('nav.doughs'),
      icon: ChefHat,
      active: pathname.startsWith('/doughs'),
    },
    {
      href: '/recipes',
      label: t('nav.recipes'),
      icon: BookOpen,
      active: pathname.startsWith('/recipes'),
    },
    {
      href: '/sauces',
      label: t('nav.sauces'),
      icon: Soup,
      active: pathname.startsWith('/sauces'),
    },
    {
      href: '/flours',
      label: t('nav.flours'),
      icon: Wheat,
      active: pathname.startsWith('/flours'),
    },
    {
      href: '/bakemyschedule',
      label: t('nav.bakemyschedule'),
      icon: Timer,
      active: pathname.startsWith('/bakemyschedule'),
    },
    {
      href: '/bakelab',
      label: t('nav.bakelab'),
      icon: FlaskConical,
      active: pathname.startsWith('/bakelab'),
    },
    {
      href: '/bakemath',
      label: t('nav.bakemath'),
      icon: Sigma,
      active: pathname.startsWith('/bakemath'),
    },
  ];

  return (
    <>
      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-[var(--color-surface)] border-b border-[var(--color-border)] shadow-xs">
        <Link href="/" className="flex items-center gap-2.5 group">
          <img
            src="/pizza.svg"
            alt="BakeItBaby Pizza"
            className="w-8 h-8 object-contain select-none drop-shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3"
          />
          <span className="font-extrabold text-xl tracking-tight font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">
            BakeIt<span className="text-[var(--color-primary)]">Baby</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <HeaderControls />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg border border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
            aria-label={t('nav.toggle')}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar (Desktop persistent + Mobile Drawer) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-[var(--color-surface)] border-r border-[var(--color-border)] transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--color-border)]">
          <Link href="/" className="flex items-center gap-3 group" onClick={() => setMobileOpen(false)}>
            <img
              src="/pizza.svg"
              alt="BakeItBaby Pizza"
              className="w-10 h-10 object-contain select-none drop-shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3"
            />
            <span className="flex flex-col leading-none">
              <span className="font-black text-2xl tracking-tight font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">
                BakeIt<span className="text-[var(--color-primary)]">Baby</span>
              </span>
              <span className="mt-1 text-[10px] font-mono text-[var(--color-text-subtle)]">v1.2.0</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  item.active
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

      </aside>
    </>
  );
}
