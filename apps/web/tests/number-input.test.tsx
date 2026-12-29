import * as React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NumberInput } from '@/components/number-input';

function Harness({ initial = 260 }: { initial?: number }) {
  const [value, setValue] = React.useState(initial);
  return (
    <>
      <NumberInput value={value} onChange={setValue} min={50} max={1000} aria-label="weight" />
      <button type="button" onClick={() => setValue(300)}>preset</button>
      <output>{value}</output>
    </>
  );
}

const field = () => screen.getByLabelText('weight') as HTMLInputElement;
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const applied = () => screen.getByRole('status').textContent;

describe('NumberInput', () => {
  it('can be cleared and retyped without a minimum jumping in', () => {
    render(<Harness />);
    type('');
    expect(field().value).toBe('');
    expect(applied()).toBe('260');
    type('2');
    expect(field().value).toBe('2');
    expect(applied()).toBe('260');
    type('275');
    expect(applied()).toBe('275');
  });

  it('restores the last value when left empty and snaps to the limits otherwise', () => {
    render(<Harness />);
    type('');
    fireEvent.blur(field());
    expect(field().value).toBe('260');
    type('5');
    fireEvent.blur(field());
    expect(field().value).toBe('50');
    type('5000');
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(applied()).toBe('1000');
  });

  it('shows a value set from outside over a half-typed one', () => {
    render(<Harness />);
    type('');
    fireEvent.click(screen.getByText('preset'));
    expect(field().value).toBe('300');
  });
});
