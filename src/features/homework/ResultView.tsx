import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { missedProblems, resultTotals, type HomeworkResult } from '../../core/homework';
import { useFormat, useMoney } from '../../games/shared/useFormat';
import { deleteResult, getResult } from '../../storage';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { geoLabel } from '../../games/shared/narration';
import { answerText, problemText, stageName } from './format';

/** One kid's homework results (DESIGN §3.4): per block, and the mistakes. */
export function ResultView({ id }: { id: string }) {
  const { t, i18n } = useTranslation(['homework', 'games']);
  const ts = useTranslation('strategies').t;
  const geo = (code: number) => geoLabel(code, ts);
  const fmt = useFormat();
  const money = useMoney();
  const [r, setR] = useState<HomeworkResult | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    void getResult(id).then((x) => !cancelled && setR(x ?? null));
    return () => {
      cancelled = true;
    };
  }, [id]);
  const missed = useMemo(() => (r ? missedProblems(r) : []), [r]);

  const back = () => navigate('/parent');
  if (r === undefined) return <Screen onBack={back}>{null}</Screen>;
  if (r === null) {
    return (
      <Screen title={t('results.title')} onBack={back}>
        <p className="muted">{t('import.bad')}</p>
      </Screen>
    );
  }
  const sum = resultTotals(r);
  const when = new Date(r.finishedAt).toLocaleString(i18n.language, {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Screen title={r.title} onBack={back}>
      <div className="pform hw">
        <section className="card">
          <p className="muted">{t('results.of', { kid: r.kid, date: when })}</p>
          <p className="hw__score">✓ {t('results.score', sum)}</p>
          <p>
            ⏱️ {t('results.time', { min: Math.max(1, Math.round(sum.ms / 60_000)) })} · 🖼️{' '}
            {t('results.helped', { count: sum.helped })}
          </p>
          <ol className="hw__results">
            {r.blocks.map((b, i) => {
              const res = r.results.find((x) => x.blockId === b.id);
              return (
                <li key={b.id}>
                  <strong>
                    {t('results.block', { n: i + 1 })}:{' '}
                    {b.kind === 'game' ? stageName(t, b) : t(`skills.${b.skill}`)}
                  </strong>
                  {res && (
                    <span className="muted">
                      {' '}
                      · ✓ {res.correct}/{res.total} · 🖼️ {res.helped}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
        <section className="card">
          <h2 className="card__title">{t('results.missed')}</h2>
          {missed.length === 0 ? (
            <p>{t('results.noMissed')}</p>
          ) : (
            <ul className="hw__missed">
              {missed.map((m, i) => (
                <li key={i}>
                  <span className="hw__problem">
                    {problemText(m.problem, fmt, money).replace(
                      '?',
                      answerText(m.problem, m.problem.answer, fmt, money, geo),
                    )}
                  </span>{' '}
                  <span className="muted">
                    —{' '}
                    {m.given === null
                      ? t('results.dontKnow')
                      : t('results.answered', {
                          given: answerText(m.problem, m.given, fmt, money, geo),
                        })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="row row--end">
          <Button variant="danger" icon="🗑️" onClick={() => void deleteResult(r.id).then(back)}>
            {t('results.delete')}
          </Button>
        </div>
      </div>
    </Screen>
  );
}
