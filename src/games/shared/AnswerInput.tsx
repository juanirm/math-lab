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
}

/** Choices to tap, or a keypad; a physical keyboard works with both. */
export function AnswerInput({ mode, choices, buffer, press, onPick, disabled, variant }: Props) {
  if (mode === 'keypad')
    return <NumberPad onKey={press} disabled={disabled} canSubmit={buffer.length > 0} />;
  return (
    <Choices
      values={choices}
      onPick={onPick}
      disabled={disabled}
      {...(variant ? { variant } : {})}
    />
  );
}
