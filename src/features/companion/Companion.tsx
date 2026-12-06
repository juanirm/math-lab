import { useApp } from '../../app/store';
import { itemById, type WearSlot } from '../../core/collection';
import { DEFAULT_CREATURE, isCreature, type CreatureId } from '../../core/creatures';
import { CREATURES } from './creatures';

export type Mood = 'idle' | 'cheer' | 'comfort';

/** Growth stage and worn items; see `CompanionLook` in the app store. */
export interface Look {
  stage: number;
  worn: Partial<Record<WearSlot, string>>;
}

interface Props {
  mood?: Mood;
  size?: number;
  /** Speech bubble text */
  say?: string | null;
  name?: string;
  /** Omit for the active kid's companion as it is now; null for a plain one (hatching). */
  look?: Look | null;
  /** Which creature; omit for the active kid's own. */
  kind?: CreatureId;
}

/** Where worn things sit on the creature, in the 120 × 120 drawing. */
const WEAR_AT: Record<WearSlot, { x: number; y: number; size: number }> = {
  head: { x: 60, y: 24, size: 34 },
  face: { x: 60, y: 58, size: 44 },
  neck: { x: 60, y: 94, size: 26 },
};

/** Smaller when just hatched, full size from the second growth stage. */
const STAGE_SCALE = [0.82, 0.92, 1, 1];

/**
 * The companion (GAMIFICATION §2): one of ten original round creatures the
 * kid hatched. It cheers and comforts; it never gets sad, sick or dies.
 */
export function Companion({ mood = 'idle', size = 120, say, name, look, kind }: Props) {
  const stored = useApp((s) => (s.look && s.look.profileId === s.activeProfileId ? s.look : null));
  const ownKind = useApp(
    (s) => s.profiles.find((p) => p.id === s.activeProfileId)?.companion?.kind,
  );
  const creature: CreatureId = kind ?? (isCreature(ownKind) ? ownKind : DEFAULT_CREATURE);
  const art = CREATURES[creature];
  const l = look === undefined ? stored : look;
  const stage = l?.stage ?? 0;
  const worn = l?.worn ?? {};
  const happyEyes = mood === 'cheer';
  const scale = STAGE_SCALE[stage] ?? 1;
  return (
    <div
      className={`companion companion--${mood} companion--${creature}`}
      style={{
        ['--size' as string]: `${size}px`,
        ['--cr-skin' as string]: art.skin,
        ['--cr-belly' as string]: art.belly,
        ['--cr-accent' as string]: art.accent,
      }}
    >
      {say && (
        <p className="companion__say" role="status">
          {say}
        </p>
      )}
      <svg viewBox="0 0 120 120" className="companion__svg" role="img" aria-label={name ?? ''}>
        <g className="companion__body">
          <g transform={`translate(60 112) scale(${scale}) translate(-60 -112)`}>
            {stage >= 3 && <circle className="companion__glow" cx="60" cy="66" r="52" />}
            {art.back}
            {!worn.head && art.top?.(stage)}
            {art.arms === 'wings'
              ? [20, 100].map((cx) => (
                  <ellipse
                    key={cx}
                    className="companion__fin"
                    cx={cx}
                    cy="70"
                    rx="9"
                    ry="16"
                    transform={`rotate(${cx < 60 ? 18 : -18} ${cx} 70)`}
                  />
                ))
              : [20, 100].map((cx) => (
                  <ellipse
                    key={cx}
                    className="companion__fin"
                    cx={cx}
                    cy={art.arms === 'paws' ? 72 : 62}
                    rx={art.arms === 'paws' ? 9 : 12}
                    ry="8"
                    transform={`rotate(${cx < 60 ? -30 : 30} ${cx} 62)`}
                  />
                ))}
            <ellipse className="companion__skin" cx="60" cy="66" rx="42" ry="40" />
            <ellipse className="companion__belly" cx="60" cy="80" rx="26" ry="20" />
            {art.front}
            {stage >= 2 && (
              <g className="companion__spots">
                <circle cx="30" cy="50" r="4" />
                <circle cx="90" cy="48" r="5" />
                <circle cx="84" cy="88" r="3" />
                <circle cx="34" cy="92" r="3.5" />
              </g>
            )}
            {stage >= 3 && (
              <path
                className="companion__star"
                d="M60 72 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z"
                transform={art.beak ? 'translate(0 9)' : undefined}
              />
            )}
            {happyEyes ? (
              <g className="companion__eyes-happy">
                <path d="M38 58 q 8 -10 16 0" />
                <path d="M66 58 q 8 -10 16 0" />
              </g>
            ) : (
              <g>
                <circle className="companion__eye" cx="46" cy="58" r="9" />
                <circle className="companion__eye" cx="74" cy="58" r="9" />
                <circle className="companion__glint" cx="49" cy="55" r="3" />
                <circle className="companion__glint" cx="77" cy="55" r="3" />
              </g>
            )}
            <circle className="companion__cheek" cx="34" cy="72" r="5" />
            <circle className="companion__cheek" cx="86" cy="72" r="5" />
            {art.beak ? (
              <path className="companion__beak" d="M53 70 L67 70 L60 80 Z" />
            ) : (
              <path
                className="companion__mouth"
                d={mood === 'comfort' ? 'M52 76 q 8 5 16 0' : 'M50 74 q 10 12 20 0'}
              />
            )}
            {art.feet === 'tentacles' ? (
              <g className="companion__tentacles">
                <path d="M36 98 q-6 8 2 16" />
                <path d="M50 102 q-4 8 2 14" />
                <path d="M70 102 q4 8 -2 14" />
                <path d="M84 98 q6 8 -2 16" />
              </g>
            ) : (
              <>
                <ellipse className="companion__foot" cx="44" cy="105" rx="10" ry="6" />
                <ellipse className="companion__foot" cx="76" cy="105" rx="10" ry="6" />
              </>
            )}
            {(Object.keys(WEAR_AT) as WearSlot[]).map((slot) => {
              const item = worn[slot] ? itemById(worn[slot]) : undefined;
              if (!item) return null;
              const at = WEAR_AT[slot];
              return (
                <text
                  key={slot}
                  className={`companion__wear companion__wear--${slot}`}
                  x={at.x}
                  y={at.y}
                  fontSize={at.size}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {item.emoji}
                </text>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
}
