import type { ReactNode } from 'react';
import { Choices } from './Choices';
import { NumberPad } from './NumberPad';

interface Props {
  mode: 'choices' | 'keypad';
  choices: readonly number[];
  buffer: string;
  press(key: string): void;
  onPick(value: number): void;
  disabled: boolean;
  variant?: 'bubbles' | 'buttons';
  /** How a choice is written (money: 2,50 €). */
  format?: (n: number) => string;
  /** Picture choices (geometry). */
  render?: (n: number) => ReactNode;
}

/** Choices to tap, or a keypad; a physical keyboard works with both. */
export function AnswerInput({
  mode,
  choices,
  buffer,
  press,
  onPick,
  disabled,
  variant,
  format,
  render,
}: Props) {
  if (mode === 'keypad')
    return <NumberPad onKey={press} disabled={disabled} canSubmit={buffer.length > 0} />;
  return (
    <Choices
      values={choices}
      onPick={onPick}
      disabled={disabled}
      {...(variant ? { variant } : {})}
      {...(format ? { format } : {})}
      {...(render ? { render } : {})}
    />
  );
}
