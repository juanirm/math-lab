import { useApp } from '../../app/store';
import { itemById, type WearSlot } from '../../core/collection';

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
 * The companion (GAMIFICATION §2): an original round sea creature with a
 * seaweed sprout. It cheers and comforts; it never gets sad, sick or dies.
 */
export function Companion({ mood = 'idle', size = 120, say, name, look }: Props) {
  const stored = useApp((s) => (s.look && s.look.profileId === s.activeProfileId ? s.look : null));
  const l = look === undefined ? stored : look;
  const stage = l?.stage ?? 0;
  const worn = l?.worn ?? {};
  const happyEyes = mood === 'cheer';
  const scale = STAGE_SCALE[stage] ?? 1;
  return (
    <div className={`companion companion--${mood}`} style={{ ['--size' as string]: `${size}px` }}>
      {say && (
        <p className="companion__say" role="status">
          {say}
        </p>
      )}
      <svg viewBox="0 0 120 120" className="companion__svg" role="img" aria-label={name ?? ''}>
        <g className="companion__body">
          <g transform={`translate(60 112) scale(${scale}) translate(-60 -112)`}>
            {stage >= 3 && <circle className="companion__glow" cx="60" cy="66" r="52" />}
            {!worn.head && (
              <path
                className="companion__sprout"
                d="M60 22 C 56 10, 62 4, 66 2 C 64 10, 70 14, 60 22 Z"
              />
            )}
            {!worn.head && stage >= 1 && (
              <path
                className="companion__sprout"
                d="M60 22 C 64 12, 56 8, 50 6 C 54 12, 50 16, 60 22 Z"
              />
            )}
            <ellipse
              className="companion__fin"
              cx="20"
              cy="62"
              rx="12"
              ry="8"
              transform="rotate(-30 20 62)"
            />
            <ellipse
              className="companion__fin"
              cx="100"
              cy="62"
              rx="12"
              ry="8"
              transform="rotate(30 100 62)"
            />
            <ellipse className="companion__skin" cx="60" cy="66" rx="42" ry="40" />
            <ellipse className="companion__belly" cx="60" cy="80" rx="26" ry="20" />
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
            <path
              className="companion__mouth"
              d={mood === 'comfort' ? 'M52 76 q 8 5 16 0' : 'M50 74 q 10 12 20 0'}
            />
            <ellipse className="companion__foot" cx="44" cy="105" rx="10" ry="6" />
            <ellipse className="companion__foot" cx="76" cy="105" rx="10" ry="6" />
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
