'use client';

import * as React from 'react';
import { NumberInput } from '@/components/number-input';

export function SectionCard({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">{title}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}

export function NumberField({
  label,
  hint,
  value,
  onChange,
  unit,
  min,
  max,
  step = 1,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="min-w-0">
        <span className="text-xs font-semibold text-[var(--color-text-main)] block">{label}</span>
        {hint && <span className="text-[11px] text-[var(--color-text-muted)] block">{hint}</span>}
      </span>
      <span className="flex items-center gap-1.5 shrink-0">
        <NumberInput
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={onChange}
          className="w-20 px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] font-mono font-bold text-xs text-right text-[var(--color-text-main)] focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
        />
        {unit && <span className="w-6 text-xs font-bold font-mono text-[var(--color-text-muted)]">{unit}</span>}
      </span>
    </label>
  );
}

export function SelectField<T extends string | number>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-xs font-semibold text-[var(--color-text-main)]">{label}</span>
      <select
        value={String(value)}
        onChange={e => {
          const match = options.find(o => String(o.value) === e.target.value);
          if (match) onChange(match.value);
        }}
        className="max-w-[60%] px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs text-[var(--color-text-main)] focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
      >
        {options.map(o => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
            value === o.value
              ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
              : 'bg-[var(--color-surface)] text-[var(--color-text-main)] border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' | 'bad' }) {
  const color =
    tone === 'ok' ? 'text-[var(--color-secondary)]' : tone === 'bad' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-main)]';
  return (
    <div className="p-2.5 rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)]">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)]">{label}</div>
      <div className={`text-sm font-bold font-mono ${color}`}>{value}</div>
    </div>
  );
}
