import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { onDial } from '../../core/clock';
import { play } from '../../juice/sound';
import { Button } from '../../ui/Button';
import { Clock } from '../../visuals';

interface Props {
  /** Minutes per tap of the small buttons: 30, 15 or 5. */
  step: number;
  /** Where the hands start (12:00 unless the level says otherwise). */
  start?: number;
  disabled: boolean;
  label: string;
  onSubmit(time: number): void;
}

/**
 * Setting a clock (E1–E3), like turning the knob on the back of a real one:
 * the long hand moves by the level's step and the short hand follows it. A
 * second pair of buttons turns a whole hour.
 */
export function SetClock({ step, start = 720, disabled, label, onSubmit }: Props) {
  const { t } = useTranslation('games');
  // Not wrapped onto the dial, so the hands never spin back the long way.
  const [raw, setRaw] = useState(start);
  const turn = (d: number) => {
    if (disabled) return;
    play('tap');
    setRaw((r) => r + d);
  };
  return (
    <div className="setclock">
      <Clock time={raw} label={label} />
      <div className="setclock__knob" role="group" aria-label={t('torre.knob')}>
        <Button
          variant="secondary"
          onClick={() => turn(-60)}
          disabled={disabled}
          aria-label={t('torre.back', { m: 60 })}
        >
          ⏪ 1 h
        </Button>
        <Button
          variant="secondary"
          onClick={() => turn(-step)}
          disabled={disabled}
          aria-label={t('torre.back', { m: step })}
        >
          ◀ {step}
        </Button>
        <Button
          variant="secondary"
          onClick={() => turn(step)}
          disabled={disabled}
          aria-label={t('torre.forward', { m: step })}
        >
          {step} ▶
        </Button>
        <Button
          variant="secondary"
          onClick={() => turn(60)}
          disabled={disabled}
          aria-label={t('torre.forward', { m: 60 })}
        >
          1 h ⏩
        </Button>
      </div>
      <Button
        variant="primary"
        size="lg"
        icon="⏰"
        disabled={disabled}
        onClick={() => onSubmit(onDial(raw))}
      >
        {t('torre.done')}
      </Button>
    </div>
  );
}
