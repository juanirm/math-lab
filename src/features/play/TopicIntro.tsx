import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { geoName } from '../../core/geometry';
import { introExample, introGallery } from '../../core/intros';
import type { SkillId } from '../../core/types';
import { geoBeats, geoOverlay, isShapePrompt } from '../../games/geo/model';
import { Replay, type ReplayStep } from '../../games/shared/Replay';
import { useClock, useFormat, useMeasure, useMoney } from '../../games/shared/useFormat';
import { ShapeFigure } from '../../visuals';
import { traceReplay } from '../practice/ProblemCard';

interface Props {
  skill: SkillId;
  /** The level's generator params: the worked example looks like the game. */
  params: unknown;
  onDone(): void;
}

/**
 * "¿Cómo va esto?" (DECISIONS 2026-12-07-036): the idea of a topic in one or
 * two sentences, then either a worked example (the game's own help, step by
 * step) or, for geometry, each shape with its name and what makes it so.
 */
export function TopicIntro({ skill, params, onDone }: Props) {
  const { t, i18n } = useTranslation('intros');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const money = useMoney();
  const clock = useClock();
  const measure = useMeasure();

  const steps = useMemo<ReplayStep[]>(() => {
    const idea = t(`idea.${skill}` as 'idea.A1');
    const gallery = introGallery(skill);
    if (gallery.length) {
      const named = gallery.flatMap((p) => {
        const name = geoName(p.answer);
        if (!isShapePrompt(p.prompt) || !name) return [];
        const sentence = t(`geo.${name}` as 'geo.square');
        return [
          {
            sentence,
            visual: (
              <ShapeFigure
                figure={p.prompt.figure}
                overlay={geoOverlay(p, geoBeats(p))}
                label={sentence}
              />
            ),
          },
        ];
      });
      return [{ sentence: `${idea} ${t('names')}`, visual: named[0]?.visual }, ...named];
    }
    const example = introExample(skill, params);
    const worked = example ? traceReplay(example, ts, fmt, money, clock, measure) : [];
    return [
      { sentence: worked.length ? `${idea} ${t('example')}` : idea, visual: worked[0]?.visual },
      ...worked,
    ];
  }, [skill, params, t, ts, fmt, money, clock]);

  return (
    <div className="intro">
      <Replay
        steps={steps}
        locale={i18n.language}
        title={t('title')}
        icon="📖"
        continueLabel={t('play')}
        onWatched={() => undefined}
        onContinue={onDone}
      />
    </div>
  );
}
