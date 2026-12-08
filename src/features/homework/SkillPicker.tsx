import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/store';
import { COURSES, type Course, type Track } from '../../core/skills';
import {
  filterRows,
  sortRows,
  STATUSES,
  statusCounts,
  type Concern,
  type SkillStatus,
  type SortKey,
} from '../../core/skillTable';
import type { SkillId } from '../../core/types';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { STATUS_ICON, useSkillRows } from './skillRows';

const TRACKS: readonly Track[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const SORTS: readonly SortKey[] = ['ladder', 'status', 'course', 'accuracy', 'last'];

const CONCERN_ICON: Record<Concern, string> = {
  accuracy: '❌',
  counting: '🖐️',
  flagged: '🙋',
  slip: '🔁',
  slow: '🐢',
};

/**
 * Choosing what a homework block practises (DECISIONS 2026-12-08-003): a
 * table of every skill with the kid's progress, filtered by topic, school
 * year and status, instead of a long list of names.
 */
export function SkillPicker({
  value,
  only,
  kidId,
  onKid,
  onPick,
  onClose,
}: {
  value: SkillId;
  /** The skills that can be chosen (game blocks: those with a game). */
  only?: readonly SkillId[];
  kidId: string | null;
  onKid(id: string): void;
  onPick(skill: SkillId): void;
  onClose(): void;
}) {
  const { t, i18n } = useTranslation('homework');
  const profiles = useApp((s) => s.profiles);
  const all = useSkillRows(kidId);
  const [text, setText] = useState('');
  const [track, setTrack] = useState<Track | ''>('');
  const [course, setCourse] = useState<Course | 0>(0);
  const [statuses, setStatuses] = useState<SkillStatus[]>([]);
  const [sort, setSort] = useState<SortKey>('ladder');
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    dialog.current?.focus();
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  const name = (s: SkillId) => t(`skills.${s}`);
  const rows = useMemo(
    () => (all ?? []).filter((r) => !only || only.includes(r.skill)),
    [all, only],
  );
  const counts = useMemo(() => statusCounts(rows), [rows]);
  const shown = useMemo(
    () =>
      sortRows(
        filterRows(
          rows,
          {
            text,
            tracks: track ? [track] : [],
            courses: course ? [course] : [],
            statuses,
          },
          (s) => t(`skills.${s}`),
        ),
        sort,
      ),
    [rows, text, track, course, statuses, sort, t],
  );
  const toggle = (s: SkillStatus) =>
    setStatuses((xs) => (xs.includes(s) ? xs.filter((x) => x !== s) : [...xs, s]));
  const date = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' }) : '—';
  const kid = profiles.find((p) => p.id === kidId);

  return (
    <div className="picker" role="presentation" onClick={onClose}>
      <div
        className="picker__panel card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="picker-title"
        tabIndex={-1}
        ref={dialog}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="picker__head">
          <h2 id="picker-title" className="card__title">
            {t('picker.title')}
          </h2>
          <Button variant="ghost" icon="✕" onClick={onClose}>
            {t('picker.close')}
          </Button>
        </header>

        {profiles.length > 0 && (
          <div className="picker__kids" role="radiogroup" aria-label={t('picker.kid')}>
            <span className="field__label">{t('picker.kid')}</span>
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === kidId}
                className="picker__kid"
                onClick={() => onKid(p.id)}
              >
                <Avatar avatar={p.avatar} size={32} />
                {p.nickname}
              </button>
            ))}
          </div>
        )}

        <div className="picker__filters">
          <label className="field picker__search">
            <span className="field__label">{t('picker.search')}</span>
            <input
              className="field__input"
              type="search"
              value={text}
              placeholder={t('picker.searchHint')}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">{t('picker.track')}</span>
            <select
              className="field__input"
              value={track}
              onChange={(e) => setTrack(e.target.value as Track | '')}
            >
              <option value="">{t('picker.all')}</option>
              {TRACKS.map((x) => (
                <option key={x} value={x}>
                  {t(`report.track${x}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('picker.course')}</span>
            <select
              className="field__input"
              value={course}
              onChange={(e) => setCourse(Number(e.target.value) as Course | 0)}
            >
              <option value={0}>{t('picker.all')}</option>
              {COURSES.map((c) => (
                <option key={c} value={c}>
                  {t('picker.courseAge', { course: c, from: c + 5, to: c + 6 })}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('picker.sort')}</span>
            <select
              className="field__input"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`picker.sorts.${s}`)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="picker__chips" role="group" aria-label={t('picker.status')}>
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={statuses.includes(s)}
              className={`picker__chip picker__chip--${s}`}
              disabled={!counts[s] && !statuses.includes(s)}
              onClick={() => toggle(s)}
            >
              {STATUS_ICON[s]} {t(`picker.statuses.${s}`)} <b>{counts[s]}</b>
            </button>
          ))}
        </div>
        {!kid && profiles.length > 0 && <p className="muted">{t('picker.noKid')}</p>}

        {all === null ? (
          <p className="muted">…</p>
        ) : shown.length === 0 ? (
          <p className="muted picker__empty">{t('picker.none')}</p>
        ) : (
          <div className="picker__scroll">
            <table className="skilltable">
              <thead>
                <tr>
                  <th scope="col">{t('picker.cols.skill')}</th>
                  <th scope="col">{t('picker.cols.course')}</th>
                  <th scope="col">{t('picker.cols.status')}</th>
                  <th scope="col">{t('picker.cols.stars')}</th>
                  <th scope="col">{t('picker.cols.accuracy')}</th>
                  <th scope="col">{t('picker.cols.last')}</th>
                  <th scope="col">
                    <span className="visually-hidden">{t('picker.pick')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr
                    key={r.skill}
                    className={`skilltable__row skilltable__row--${r.status}`}
                    aria-selected={r.skill === value}
                    onClick={() => onPick(r.skill)}
                  >
                    <th scope="row" className="skilltable__name">
                      <span>{name(r.skill)}</span>
                      <span className="muted skilltable__track">
                        {r.skill} · {t(`report.track${r.track}`)}
                      </span>
                    </th>
                    <td data-label={t('picker.cols.course')}>
                      {t('picker.courseShort', { course: r.course })}
                    </td>
                    <td data-label={t('picker.cols.status')} className="skilltable__status">
                      <span className={`badge badge--${r.status}`}>
                        {STATUS_ICON[r.status]} {t(`picker.statuses.${r.status}`)}
                      </span>
                      {r.concerns.length > 0 && (
                        <ul className="skilltable__concerns">
                          {r.concerns.map((c) => (
                            <li key={c}>
                              <span aria-hidden="true">{CONCERN_ICON[c]}</span>{' '}
                              {t(`picker.concerns.${c}`)}
                            </li>
                          ))}
                        </ul>
                      )}
                      {r.status === 'early' && (
                        <span className="muted skilltable__missing">
                          {t('picker.needs', { list: r.missing.map(name).join(', ') })}
                        </span>
                      )}
                    </td>
                    <td data-label={t('picker.cols.stars')} className="skilltable__stars">
                      <span aria-label={t('picker.starsOf', { count: r.best })}>
                        {'⭐'.repeat(r.best)}
                        <span className="skilltable__nostar">{'☆'.repeat(3 - r.best)}</span>
                      </span>
                    </td>
                    <td data-label={t('picker.cols.accuracy')}>
                      {r.accuracy === null
                        ? '—'
                        : `${Math.round(r.accuracy * 100)} % · ${t('picker.answers', { count: r.attempts })}`}
                    </td>
                    <td data-label={t('picker.cols.last')}>{date(r.lastAt)}</td>
                    <td>
                      <Button
                        variant={r.skill === value ? 'primary' : 'secondary'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPick(r.skill);
                        }}
                      >
                        {r.skill === value ? `✓ ${t('picker.chosen')}` : t('picker.pick')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted picker__legend">{t('picker.legend')}</p>
      </div>
    </div>
  );
}
