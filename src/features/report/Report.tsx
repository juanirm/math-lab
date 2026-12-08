import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { ageInMonths, slowAreas, type SlowArea } from '../../core/helpTiming';
import { kidReport, lastDays, type SkillReport, type WeekPoint } from '../../core/report';
import { SKILLS } from '../../core/skills';
import type { Stars } from '../../core/mastery';
import { resultTotals, type HomeworkResult } from '../../core/homework';
import { formatter, moneyFormatter } from '../../games/shared/useFormat';
import { progressSource } from '../../family/progress';
import { getDayTime, getKidSettings, listResults } from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { problemLabel } from './problemLabel';

interface Data {
  skills: SkillReport[];
  days: { day: string; minutes: number }[];
  homework: HomeworkResult[];
  /** Slower than expected for the age (core/helpTiming.ts). */
  slow: SlowArea[];
  /** Whether the parent set the birth month (otherwise a reference age is used). */
  hasAge: boolean;
  /** When the numbers are the tablet's exported progress (on the parents' computer). */
  snapshotAt: string | null;
}

/** The parent report (LEARNING §6): evidence, not a diagnosis. Printable as a PDF. */
export function Report({ profileId }: { profileId: string }) {
  const { t, i18n } = useTranslation('homework');
  const ts = useTranslation('strategies').t;
  const profile = useApp((s) => s.profiles.find((p) => p.id === profileId));
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const now = new Date();
      const [src, results, kid] = await Promise.all([
        progressSource(profileId),
        listResults(),
        getKidSettings(profileId),
      ]);
      const age = kid.birth ? ageInMonths(kid.birth, now) : null;
      const days =
        src.days?.slice(-14) ??
        (await Promise.all(
          lastDays(now, 14).map(async (day) => ({
            day,
            minutes: Math.round((await getDayTime(profileId, day)).usedMs / 60_000),
          })),
        ));
      if (cancelled) return;
      setData({
        skills: kidReport(src.attempts, src.bestStars as Partial<Record<string, Stars>>, now),
        days,
        homework: results.filter((r) => r.kid === profile?.nickname),
        slow: slowAreas(src.attempts, age),
        hasAge: age !== null,
        snapshotAt: src.snapshotAt,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [profileId, profile?.nickname]);

  const back = () => navigate('/parent');
  if (!profile) return <Screen onBack={back}>{null}</Screen>;
  const week = data?.days.slice(-7).reduce((n, d) => n + d.minutes, 0) ?? 0;
  const maxMin = Math.max(15, ...(data?.days.map((d) => d.minutes) ?? [0]));
  const dayLabel = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString(i18n.language, { weekday: 'narrow' });
  const secs = (ms: number | null) =>
    ms === null
      ? '—'
      : t('report.seconds', {
          s: (ms / 1000).toLocaleString(i18n.language, { maximumFractionDigits: 1 }),
        });

  const label = {
    num: formatter(i18n.language),
    money: moneyFormatter(i18n.language),
    geo: (name: string) => ts(`geo.${name as 'square'}`),
  };

  const download = () => {
    const blob = new Blob(
      [JSON.stringify({ kid: profile.nickname, at: new Date().toISOString(), ...data }, null, 2)],
      { type: 'application/json' },
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `math-lab-informe-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Screen title={t('report.title', { name: profile.nickname })} onBack={back} className="report">
      <div className="pform">
        <div className="row report__actions no-print">
          <Avatar avatar={profile.avatar} size={56} />
          <Button icon="🖨️" onClick={() => window.print()}>
            {t('report.print')}
          </Button>
          <Button variant="ghost" icon="⬇️" onClick={download}>
            {t('report.json')}
          </Button>
        </div>
        {data?.snapshotAt && (
          <p className="msg msg--ok">
            📱{' '}
            {t('report.fromTablet', {
              date: new Date(data.snapshotAt).toLocaleString(i18n.language, {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }),
            })}
          </p>
        )}
        <p className="muted">{t('report.note')}</p>

        <section className="card">
          <h2 className="card__title">⏱️ {t('report.time')}</h2>
          <p className="muted">
            {t('report.last14')} · {t('report.week', { min: week })}
          </p>
          <div className="bars" role="img" aria-label={t('report.week', { min: week })}>
            {data?.days.map((d) => (
              <div key={d.day} className="bars__col" title={`${d.day}: ${d.minutes} min`}>
                <span className="bars__n">{d.minutes || ''}</span>
                <span
                  className="bars__bar"
                  style={{ height: `${Math.round((d.minutes / maxMin) * 100)}%` }}
                />
                <span className="bars__day">{dayLabel(d.day)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="card__title">🐢 {t('report.slowTitle')}</h2>
          <p className="muted">
            {t('report.slowNote')} {!data?.hasAge && t('report.slowNoAge')}
          </p>
          {data && data.slow.length === 0 && <p>{t('report.slowNone')}</p>}
          <ul className="slow">
            {data?.slow.map((a) => {
              const problems = a.slowest
                .map((k) => ({ ...k, text: problemLabel(a.skill, k.key, label) }))
                .filter((k) => k.text !== null);
              return (
                <li key={a.skill} className="slow__row">
                  <div className="skills__head">
                    <strong>{t(`skills.${a.skill}`)}</strong>
                    <span className="slow__ratio">
                      ×{a.ratio.toLocaleString(i18n.language, { maximumFractionDigits: 1 })}
                    </span>
                  </div>
                  <p className="muted">
                    {t('report.slowTimes', { kid: secs(a.medianMs), exp: secs(a.expectedMs) })}
                  </p>
                  {problems.length > 0 && (
                    <p>
                      {t('report.slowProblems')}{' '}
                      {problems.map((k, i) => (
                        <span key={k.key}>
                          {i > 0 && ' · '}
                          <strong className="slow__problem">{k.text}</strong> ({secs(k.medianMs)})
                        </span>
                      ))}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <h2 className="card__title">🪜 {t('report.skills')}</h2>
          {data && data.skills.length === 0 && <p className="muted">{t('report.noData')}</p>}
          <ul className="skills">
            {data?.skills.map((s, i, all) => {
              const dir = trendDirection(s.trend);
              const track = SKILLS[s.skill].track;
              const newTrack = i === 0 || SKILLS[all[i - 1]!.skill].track !== track;
              return (
                <li key={s.skill} className="skills__row">
                  {newTrack && <h3 className="skills__track">{t(`report.track${track}`)}</h3>}
                  <div className="skills__head">
                    <strong>{t(`skills.${s.skill}`)}</strong>
                    <span className="skills__stars" aria-label={`${s.best}/3`}>
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={n <= s.best ? 'is-on' : ''}>
                          ★
                        </span>
                      ))}
                    </span>
                  </div>
                  <dl className="skills__nums">
                    <div>
                      <dt>{t('report.accuracy')}</dt>
                      <dd>{Math.round(s.accuracy * 100)} %</dd>
                    </div>
                    <div>
                      <dt>{t('report.independent')}</dt>
                      <dd>{Math.round(s.independence * 100)} %</dd>
                    </div>
                    <div>
                      <dt>{t('report.median')}</dt>
                      <dd>{secs(s.medianMs)}</dd>
                    </div>
                    <div>
                      <dt>{t('report.trend')}</dt>
                      <dd>
                        <Sparkline points={s.trend} />
                      </dd>
                    </div>
                  </dl>
                  <p className="skills__flags">
                    <span className="muted">{t('report.attempts', { count: s.attempts })}</span>
                    {dir === 'faster' && (
                      <span className="flag flag--ok">📉 {t('report.faster')}</span>
                    )}
                    {dir === 'slower' && <span className="flag">📈 {t('report.slower')}</span>}
                    {s.counting && (
                      <span className="flag flag--warn">🐢 {t('report.counting')}</span>
                    )}
                    {s.slip && (
                      <span className="flag flag--warn">
                        🔎{' '}
                        {t(`report.slip.${s.slip.kind as 'lost-carry'}`, { count: s.slip.count })}
                      </span>
                    )}
                    {s.flaggedHard > 0 && (
                      <span className="flag">🙋 {t('report.hard', { count: s.flaggedHard })}</span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {data && data.homework.length > 0 && (
          <section className="card">
            <h2 className="card__title">📚 {t('report.homework')}</h2>
            <ul className="plist">
              {data.homework.map((r) => {
                const sum = resultTotals(r);
                return (
                  <li key={r.id} className="plist__row">
                    <div className="plist__info">
                      <strong>{r.title}</strong>
                      <span className="muted">
                        {new Date(r.finishedAt).toLocaleDateString(i18n.language)} · ✓ {sum.correct}
                        /{sum.total}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </Screen>
  );
}

/** First vs last week with data: 15 % faster or slower counts as a trend. */
function trendDirection(points: WeekPoint[]): 'faster' | 'slower' | null {
  const ms = points.filter((p) => p.medianMs !== null && p.n >= 3).map((p) => p.medianMs!);
  if (ms.length < 2) return null;
  const ratio = ms.at(-1)! / ms[0]!;
  return ratio < 0.85 ? 'faster' : ratio > 1.15 ? 'slower' : null;
}

/** Median answer time per week; lower is faster. Gaps where there was no play. */
function Sparkline({ points }: { points: WeekPoint[] }) {
  const w = 120;
  const h = 32;
  const vals = points.map((p) => p.medianMs);
  const known = vals.filter((v): v is number => v !== null);
  if (known.length === 0) return <span className="muted">—</span>;
  const max = Math.max(...known) * 1.1;
  const min = Math.min(...known) * 0.9;
  const x = (i: number) => (i / Math.max(1, points.length - 1)) * (w - 6) + 3;
  const y = (v: number) => (max === min ? h / 2 : h - 3 - ((v - min) / (max - min)) * (h - 6));
  let d = '';
  let pen = false;
  vals.forEach((v, i) => {
    if (v === null) {
      pen = false;
      return;
    }
    d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
    pen = true;
  });
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      <path d={d} />
      {vals.map((v, i) => (v === null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={2.5} />))}
    </svg>
  );
}
