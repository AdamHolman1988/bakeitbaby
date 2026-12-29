'use client';

import * as React from 'react';

type NativeProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'min' | 'max'>;

export interface NumberInputProps extends NativeProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}

/**
 * Number input that can be cleared while typing. The typed text is kept as a draft:
 * values inside min–max apply immediately, anything else waits until the field is left,
 * where it snaps to the nearest limit (or back to the last value when left empty).
 */
export function NumberInput({ value, onChange, min, max, onBlur, onKeyDown, ...rest }: NumberInputProps) {
  const [draft, setDraft] = React.useState<{ text: string; appliedValue: number } | null>(null);

  // A draft only counts while the value it was typed against is current, so sliders and presets win.
  const text = draft && draft.appliedValue === value ? draft.text : String(value);

  const commit = () => {
    if (!draft) return;
    if (draft.appliedValue === value && draft.text.trim() !== '') {
      const clamped = Math.max(min, Math.min(max, Number(draft.text)));
      if (!Number.isNaN(clamped) && clamped !== value) onChange(clamped);
    }
    setDraft(null);
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      value={text}
      onChange={e => {
        const raw = e.target.value;
        const parsed = Number(raw);
        const isValid = raw.trim() !== '' && !Number.isNaN(parsed) && parsed >= min && parsed <= max;
        setDraft({ text: raw, appliedValue: isValid ? parsed : value });
        if (isValid && parsed !== value) onChange(parsed);
      }}
      onBlur={e => {
        commit();
        onBlur?.(e);
      }}
      onKeyDown={e => {
        if (e.key === 'Enter') commit();
        onKeyDown?.(e);
      }}
    />
  );
}
