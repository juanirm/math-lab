import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { decodeResult } from '../../codec/homework';
import { checkHomeworkCode, type HomeworkCheck } from '../../family/links';
import { assignToKid, saveResult } from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';

/**
 * `#/hw/<code>`: someone opened a homework link on this tablet (ARCHITECTURE
 * §5.2). The adult picks the kid; opening it again does nothing new.
 */
export function ImportHomework({ code }: { code: string }) {
  const { t } = useTranslation('homework');
  const profiles = useApp((s) => s.profiles);
  const activeId = useApp((s) => s.activeProfileId);
  const [checked, setChecked] = useState<{ code: string; result: HomeworkCheck } | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const toStart = () => navigate(activeId ? `/play/${activeId}` : '/', { replace: true });
  useEffect(() => {
    let cancelled = false;
    void checkHomeworkCode(code).then((result) => {
      if (!cancelled) setChecked({ code, result });
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!checked || checked.code !== code) return <div className="screen" />;
  const { result } = checked;
  if (!result.ok) {
    return (
      <Screen title={t('import.title')} onBack={toStart}>
        <p className="hw__center">
          ⚠️ {t(result.reason === 'bad' ? 'import.bad' : `import.${result.reason}`)}
        </p>
      </Screen>
    );
  }
  const { assignment } = result;
  return (
    <Screen title={t('import.title')} onBack={toStart}>
      <div className="hw hw__center">
        <h2>📚 {assignment.title}</h2>
        {result.signed && <p className="msg msg--ok">✓ {t('import.signed')}</p>}
        {assignment.message && <p className="hw__note">“{assignment.message}”</p>}
        {done ? (
          <>
            <p className="msg msg--ok">✓ {t('import.done', { name: done })}</p>
            <Button variant="primary" size="lg" onClick={toStart}>
              {t('import.toStart')}
            </Button>
          </>
        ) : profiles.length === 0 ? (
          <p>{t('import.noKids')}</p>
        ) : (
          <>
            <p className="hw__ask">{t('import.forWhom')}</p>
            <div className="row row--center">
              {profiles.map((p) => (
                <Button
                  key={p.id}
                  size="lg"
                  onClick={() => void assignToKid(assignment, p.id).then(() => setDone(p.nickname))}
                >
                  <Avatar avatar={p.avatar} size={48} />
                  {p.nickname}
                </Button>
              ))}
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}

/**
 * `#/results/<code>`: a results link opened on the parent's device
 * (ARCHITECTURE §5.3). It is saved, then shown behind the parent PIN.
 */
export function ImportResult({ code }: { code: string }) {
  const { t } = useTranslation('homework');
  const result = useMemo(() => decodeResult(code), [code]);
  useEffect(() => {
    if (!result) return;
    void saveResult(result).then(() =>
      navigate(`/parent/results/${encodeURIComponent(result.id)}`, { replace: true }),
    );
  }, [result]);
  if (result) return <div className="screen" />;
  return (
    <Screen title={t('results.title')} onBack={() => navigate('/', { replace: true })}>
      <p className="hw__center">⚠️ {t('import.bad')}</p>
    </Screen>
  );
}
