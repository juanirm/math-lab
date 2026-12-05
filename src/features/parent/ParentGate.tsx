import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { getParentSettings, hashSecret, saveParentSettings, verifySecret } from '../../storage';
import type { SecretHash } from '../../storage';
import { Button } from '../../ui/Button';
import { PinPad } from '../../ui/PinPad';
import { Screen } from '../../ui/Screen';

type Mode =
  | { kind: 'loading' }
  | { kind: 'enter'; pin: SecretHash }
  | { kind: 'create' }
  | { kind: 'confirm'; first: string }
  | { kind: 'reset'; a: number; b: number };

const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** The 4-digit PIN in front of the parent area (GAMIFICATION §5). */
export function ParentGate() {
  const { t } = useTranslation(['parent', 'common']);
  const unlock = useApp((s) => s.unlockParent);
  const [mode, setMode] = useState<Mode>({ kind: 'loading' });
  const [error, setError] = useState<string>();

  useEffect(() => {
    void getParentSettings().then((s) =>
      setMode(s.pin ? { kind: 'enter', pin: s.pin } : { kind: 'create' }),
    );
  }, []);

  const back = () => navigate('/');

  if (mode.kind === 'loading') return <Screen onBack={back}>{null}</Screen>;

  if (mode.kind === 'reset')
    return <ResetPin mode={mode} onBack={back} onSolved={() => setMode({ kind: 'create' })} />;

  const content =
    mode.kind === 'enter' ? (
      <PinPad
        title={t('pin.enter')}
        error={error}
        onComplete={async (pin) => {
          if (await verifySecret(pin, mode.pin)) {
            unlock();
            return true;
          }
          setError(t('pin.wrong'));
          return false;
        }}
      />
    ) : mode.kind === 'create' ? (
      <PinPad
        key="create"
        title={t('pin.create')}
        hint={t('pin.createHint')}
        error={error}
        onComplete={(pin) => {
          setError(undefined);
          setMode({ kind: 'confirm', first: pin });
        }}
      />
    ) : (
      <PinPad
        key="confirm"
        title={t('pin.confirm')}
        onComplete={async (pin) => {
          if (pin !== mode.first) {
            setError(t('pin.mismatch'));
            setMode({ kind: 'create' });
            return false;
          }
          await saveParentSettings({ pin: await hashSecret(pin) });
          unlock();
          return true;
        }}
      />
    );

  return (
    <Screen onBack={back} title={t('title')}>
      {content}
      {mode.kind === 'enter' && (
        <div className="gate__forgot">
          <Button
            variant="ghost"
            onClick={() => {
              setError(undefined);
              setMode({ kind: 'reset', a: randomInt(13, 29), b: randomInt(12, 19) });
            }}
          >
            {t('pin.forgot')}
          </Button>
        </div>
      )}
    </Screen>
  );
}

/** "Forgot PIN": a multiplication an adult can do and a 3º kid can't (yet). Data is kept. */
function ResetPin({
  mode,
  onBack,
  onSolved,
}: {
  mode: { a: number; b: number };
  onBack(): void;
  onSolved(): void;
}) {
  const { t } = useTranslation(['parent', 'common']);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Number(value) === mode.a * mode.b) onSolved();
    else setWrong(true);
  };
  return (
    <Screen onBack={onBack} title={t('title')}>
      <form className="card gate__reset" onSubmit={submit}>
        <label className="field">
          <span className="field__label">{t('pin.resetQuestion', { a: mode.a, b: mode.b })}</span>
          <input
            className="field__input"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          />
          {wrong && <span className="field__error">{t('pin.resetWrong')}</span>}
        </label>
        <Button type="submit" variant="primary">
          {t('common:ok')}
        </Button>
      </form>
    </Screen>
  );
}
