'use client';

import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { SettingsModal } from '@/components/settings-modal';

export function HeaderControls() {
  return (
    <div className="flex items-center gap-2">
      <SettingsModal />
      <LanguageSwitcher />
      <ThemeToggle />
    </div>
  );
}
