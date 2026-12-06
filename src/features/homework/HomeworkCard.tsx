import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { resultTotals, totalItems, type HomeworkResult } from '../../core/homework';
import {
  assignToKid,
  deleteKidAssignment,
  deleteSentAssignment,
  listKidAssignments,
  listResults,
  listSentAssignments,
  type KidAssignment,
  type SentAssignment,
} from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { doneItems } from './doneItems';
import { homeworkLink } from './links';
import { ShareBox } from './ShareBox';

/** Parent dashboard: homework built, given out on this tablet, and results back. */
export function HomeworkCard() {
  const { t, i18n } = useTranslation('homework');
  const profiles = useApp((s) => s.profiles);
  const [sent, setSent] = useState<SentAssignment[]>([]);
  const [kids, setKids] = useState<KidAssignment[]>([]);
  const [results, setResults] = useState<HomeworkResult[]>([]);
  const [open, setOpen] = useState<{ id: string; what: 'share' | 'assign' } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listSentAssignments(), listKidAssignments(), listResults()]).then(
      ([s, k, r]) => {
        if (cancelled) return;
        setSent(s);
        setKids(k);
        setResults(r);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [tick]);
  const reload = () => setTick((n) => n + 1);
  const date = (iso: string) =>
    new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
    });
  const nick = (id: string) => profiles.find((p) => p.id === id);

  return (
    <section className="card">
      <h2 className="card__title">📚 {t('list.title')}</h2>
      <Button variant="primary" icon="＋" onClick={() => navigate('/parent/homework/new')}>
        {t('list.new')}
      </Button>

      {sent.length === 0 && <p className="muted">{t('list.empty')}</p>}
      {sent.length > 0 && <h3 className="hw__sub">{t('list.sent')}</h3>}
      <ul className="plist">
        {sent.map(({ assignment: a }) => (
          <li key={a.id} className="plist__row plist__row--wrap">
            <div className="plist__info">
              <strong>{a.title}</strong>
              <span className="muted">
                {totalItems(a.blocks)} ✏️{a.due ? ` · ${t('list.due', { date: date(a.due) })}` : ''}
                {a.reward ? ` · 💎 ${a.reward}` : ''}
              </span>
            </div>
            <div className="row">
              <Button icon="👧" onClick={() => setOpen({ id: a.id, what: 'assign' })}>
                {t('list.assign')}
              </Button>
              <Button icon="📤" onClick={() => setOpen({ id: a.id, what: 'share' })}>
                {t('list.share')}
              </Button>
              <Button
                variant="ghost"
                icon="✏️"
                aria-label={t('list.edit')}
                onClick={() => navigate(`/parent/homework/${a.id}`)}
              />
              <Button
                variant="ghost"
                icon="🗑️"
                aria-label={t('list.delete')}
                onClick={() => void deleteSentAssignment(a.id).then(reload)}
              />
            </div>
            {open?.id === a.id && open.what === 'share' && (
              <div className="hw__panel">
                <ShareBox url={homeworkLink(a)} intro={t('share.hw')} title={a.title} />
              </div>
            )}
            {open?.id === a.id && open.what === 'assign' && (
              <div className="hw__panel row">
                {profiles.map((p) => {
                  const has = kids.some((k) => k.profileId === p.id && k.assignment.id === a.id);
                  return (
                    <Button
                      key={p.id}
                      variant={has ? 'primary' : 'secondary'}
                      onClick={() => void assignToKid(a, p.id).then(reload)}
                    >
                      <Avatar avatar={p.avatar} size={32} />
                      {has ? `✓ ${p.nickname}` : p.nickname}
                    </Button>
                  );
                })}
              </div>
            )}
          </li>
        ))}
      </ul>

      {kids.length > 0 && <h3 className="hw__sub">{t('list.kids')}</h3>}
      <ul className="plist">
        {kids.map((k) => {
          const p = nick(k.profileId);
          const total = totalItems(k.assignment.blocks);
          const status = k.progress.finishedAt
            ? t('list.status.done')
            : k.progress.startedAt
              ? t('list.status.doing', { done: doneItems(k), total })
              : t('list.status.todo');
          return (
            <li key={k.id} className="plist__row">
              {p && <Avatar avatar={p.avatar} size={40} />}
              <div className="plist__info">
                <strong>{k.assignment.title}</strong>
                <span className="muted">
                  {p?.nickname} · {status}
                </span>
              </div>
              <Button
                variant="ghost"
                icon="🗑️"
                aria-label={t('list.delete')}
                onClick={() => {
                  if (window.confirm(t('list.confirmDelete')))
                    void deleteKidAssignment(k.id).then(reload);
                }}
              />
            </li>
          );
        })}
      </ul>

      <h3 className="hw__sub">{t('list.results')}</h3>
      {results.length === 0 && <p className="muted">{t('list.noResults')}</p>}
      <ul className="plist">
        {results.map((r) => {
          const sum = resultTotals(r);
          return (
            <li key={r.id} className="plist__row">
              <div className="plist__info">
                <strong>{r.title}</strong>
                <span className="muted">
                  {r.kid} · {date(r.finishedAt)} · ✓ {sum.correct}/{sum.total}
                </span>
              </div>
              <Button
                icon="📊"
                onClick={() => navigate(`/parent/results/${encodeURIComponent(r.id)}`)}
              >
                {t('results.title')}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
