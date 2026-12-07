import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { GENERATORS } from '../../core/generators';
import {
  BLOCK_SUPPORTS,
  blockProblems,
  COUNTS,
  isAssignment,
  MAX_BLOCKS,
  REWARDS,
  ROUNDS,
  totalItems,
  type Assignment,
  type Block,
  type BlockSupport,
} from '../../core/homework';
import type { SkillId } from '../../core/types';
import { useFormat, useMoney } from '../../games/shared/useFormat';
import { assignToKid, listSentAssignments, newId, saveSentAssignment } from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { Toggle } from '../../ui/Toggle';
import { ISLANDS } from '../adventure/world';
import { problemText, stageName } from './format';
import { homeworkLink } from './links';
import { ShareBox } from './ShareBox';

const SKILLS = Object.keys(GENERATORS) as SkillId[];
/** Game blocks pick one of the map's stages (game + level + its skill). */
const STAGES = ISLANDS.flatMap((i) => i.stages);
const stageKey = (s: { game: string; level: string }) => `${s.game}/${s.level}`;
const freshSeed = () => Math.floor(Math.random() * 2 ** 32).toString(36);

const newExercise = (): Block => ({
  id: newId().slice(0, 8),
  kind: 'exercise',
  skill: 'A4',
  count: 10,
  support: 'adaptive',
  hints: true,
});
const newGame = (): Block => ({
  id: newId().slice(0, 8),
  kind: 'game',
  game: STAGES[0]!.game,
  level: STAGES[0]!.level,
  skill: STAGES[0]!.skill,
  rounds: 5,
  support: 'adaptive',
  hints: true,
});

/** The homework builder (DESIGN §3.4): blocks of settings plus a seed, never problems. */
export function Builder({ id }: { id: string | null }) {
  const { t } = useTranslation(['homework', 'games']);
  const [draft, setDraft] = useState<Assignment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Assignment | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const existing = id ? (await listSentAssignments()).find((s) => s.id === id) : undefined;
      if (cancelled) return;
      setDraft(
        existing?.assignment ?? {
          v: 1,
          id: newId().slice(0, 12),
          title: '',
          seed: freshSeed(),
          reward: 0,
          blocks: [newExercise()],
          createdAt: new Date().toISOString(),
        },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!draft) return <Screen title={t('builder.title')}>{null}</Screen>;
  if (saved) return <AfterSave assignment={saved} onEdit={() => setSaved(null)} />;

  const set = (patch: Partial<Assignment>) => setDraft({ ...draft, ...patch });
  const setBlock = (i: number, b: Block) =>
    set({ blocks: draft.blocks.map((x, k) => (k === i ? b : x)) });
  const move = (i: number, by: number) => {
    const blocks = [...draft.blocks];
    const [b] = blocks.splice(i, 1);
    blocks.splice(i + by, 0, b!);
    set({ blocks });
  };

  const save = async () => {
    const a: Assignment = { ...draft, title: draft.title.trim() };
    if (!a.message?.trim()) delete a.message;
    if (!a.due) delete a.due;
    if (!a.title) return setError(t('builder.needTitle'));
    if (!a.blocks.length) return setError(t('builder.needBlock'));
    if (!isAssignment(a)) return setError(t('builder.needTitle'));
    await saveSentAssignment(a);
    setError(null);
    setSaved(a);
  };

  return (
    <Screen
      title={id ? t('builder.editTitle') : t('builder.title')}
      onBack={() => navigate('/parent')}
    >
      <div className="pform hw">
        <label className="field">
          <span className="field__label">{t('builder.name')}</span>
          <input
            className="field__input"
            value={draft.title}
            maxLength={120}
            placeholder={t('builder.namePlaceholder')}
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field__label">{t('builder.message')}</span>
          <textarea
            className="field__input hw__message"
            value={draft.message ?? ''}
            maxLength={500}
            rows={2}
            onChange={(e) => set({ message: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field__label">{t('builder.due')}</span>
          <input
            className="field__input"
            type="date"
            value={draft.due ?? ''}
            onChange={(e) => set({ due: e.target.value })}
          />
        </label>
        <Segmented
          label={t('builder.reward')}
          value={draft.reward}
          options={REWARDS.map((r) => ({
            value: r as number,
            label: r ? `💎 ${r}` : t('builder.rewardNone'),
          }))}
          onChange={(reward) => set({ reward })}
        />

        <h2 className="card__title">{t('builder.blocks')}</h2>
        <ol className="hw__blocks">
          {draft.blocks.map((b, i) => (
            <li key={b.id} className="card hw__block">
              <BlockEditor seed={draft.seed} block={b} onChange={(nb) => setBlock(i, nb)} />
              <div className="row">
                <Button variant="ghost" icon="↑" disabled={i === 0} onClick={() => move(i, -1)}>
                  {t('builder.up')}
                </Button>
                <Button
                  variant="ghost"
                  icon="↓"
                  disabled={i === draft.blocks.length - 1}
                  onClick={() => move(i, 1)}
                >
                  {t('builder.down')}
                </Button>
                <Button
                  variant="ghost"
                  icon="✕"
                  onClick={() => set({ blocks: draft.blocks.filter((_, k) => k !== i) })}
                >
                  {t('builder.remove')}
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <div className="row">
          <Button
            icon="＋ ✏️"
            disabled={draft.blocks.length >= MAX_BLOCKS}
            onClick={() => set({ blocks: [...draft.blocks, newExercise()] })}
          >
            {t('builder.addExercise')}
          </Button>
          <Button
            icon="＋ 🎮"
            disabled={draft.blocks.length >= MAX_BLOCKS}
            onClick={() => set({ blocks: [...draft.blocks, newGame()] })}
          >
            {t('builder.addGame')}
          </Button>
          <Button variant="ghost" icon="🔀" onClick={() => set({ seed: freshSeed() })}>
            {t('builder.shuffle')}
          </Button>
        </div>
        <p className="muted">{t('builder.total', { count: totalItems(draft.blocks) })}</p>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        <div className="row row--end">
          <Button variant="primary" size="lg" icon="✓" onClick={() => void save()}>
            {t('builder.save')}
          </Button>
        </div>
      </div>
    </Screen>
  );
}

function BlockEditor({
  seed,
  block,
  onChange,
}: {
  seed: string;
  block: Block;
  onChange(b: Block): void;
}) {
  const { t } = useTranslation(['homework', 'games']);
  const fmt = useFormat();
  const money = useMoney();
  const examples = useMemo(
    () =>
      block.kind === 'exercise'
        ? blockProblems(seed, { ...block, count: Math.min(3, block.count) })
        : [],
    [seed, block],
  );
  const support = (
    <Segmented
      label={t('builder.support')}
      value={block.support}
      options={BLOCK_SUPPORTS.map((s) => ({ value: s, label: t(`support.${s}`) }))}
      onChange={(s: BlockSupport) => onChange({ ...block, support: s })}
    />
  );
  const hints = (
    <Toggle
      label={t('builder.hints')}
      checked={block.hints}
      onChange={(h) => onChange({ ...block, hints: h })}
    />
  );

  if (block.kind === 'game') {
    return (
      <>
        <p className="hw__kind">🎮 {t('builder.game')}</p>
        <label className="field">
          <span className="field__label">{t('builder.stage')}</span>
          <select
            className="field__input"
            value={stageKey(block)}
            onChange={(e) => {
              const s = STAGES.find((x) => stageKey(x) === e.target.value)!;
              onChange({ ...block, game: s.game, level: s.level, skill: s.skill });
            }}
          >
            {STAGES.map((s) => (
              <option key={stageKey(s)} value={stageKey(s)}>
                {stageName(t, s)}
              </option>
            ))}
          </select>
        </label>
        <Segmented
          label={t('builder.rounds')}
          value={block.rounds}
          options={ROUNDS.map((n) => ({ value: n as number, label: String(n) }))}
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        {support}
        {hints}
      </>
    );
  }
  return (
    <>
      <p className="hw__kind">✏️ {t('builder.exercise')}</p>
      <label className="field">
        <span className="field__label">{t('builder.skill')}</span>
        <select
          className="field__input"
          value={block.skill}
          onChange={(e) => onChange({ ...block, skill: e.target.value as SkillId })}
        >
          {SKILLS.map((s) => (
            <option key={s} value={s}>
              {t(`skills.${s}`)}
            </option>
          ))}
        </select>
      </label>
      <Segmented
        label={t('builder.count')}
        value={block.count}
        options={COUNTS.map((n) => ({ value: n as number, label: String(n) }))}
        onChange={(count) => onChange({ ...block, count })}
      />
      {support}
      {hints}
      <p className="muted hw__preview">
        {t('builder.preview')}: {examples.map((p) => problemText(p, fmt, money)).join('   ·   ')}
      </p>
    </>
  );
}

/** After saving: give it to a kid on this tablet, or share the link. */
function AfterSave({ assignment, onEdit }: { assignment: Assignment; onEdit(): void }) {
  const { t } = useTranslation('homework');
  const profiles = useApp((s) => s.profiles);
  const [done, setDone] = useState<string[]>([]);
  return (
    <Screen title={assignment.title} onBack={() => navigate('/parent')}>
      <div className="pform hw">
        <section className="card">
          <h2 className="card__title">{t('builder.assignTo')}</h2>
          <div className="row">
            {profiles.map((p) => (
              <Button
                key={p.id}
                variant={done.includes(p.id) ? 'primary' : 'secondary'}
                onClick={() =>
                  void assignToKid(assignment, p.id).then(() => setDone((d) => [...d, p.id]))
                }
              >
                <Avatar avatar={p.avatar} size={36} />
                {done.includes(p.id)
                  ? `✓ ${t('builder.assigned', { name: p.nickname })}`
                  : p.nickname}
              </Button>
            ))}
          </div>
        </section>
        <section className="card">
          <h2 className="card__title">{t('builder.orShare')}</h2>
          <ShareBox url={homeworkLink(assignment)} intro={t('share.hw')} title={assignment.title} />
        </section>
        <div className="row row--end">
          <Button variant="ghost" icon="✏️" onClick={onEdit}>
            {t('list.edit')}
          </Button>
          <Button variant="primary" icon="✓" onClick={() => navigate('/parent')}>
            {t('share.close')}
          </Button>
        </div>
      </div>
    </Screen>
  );
}
