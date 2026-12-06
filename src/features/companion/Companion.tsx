export type Mood = 'idle' | 'cheer' | 'comfort';

interface Props {
  mood?: Mood;
  size?: number;
  /** Speech bubble text */
  say?: string | null;
  name?: string;
}

/**
 * The companion (GAMIFICATION §2): an original round sea creature with a
 * seaweed sprout. It cheers and comforts; it never gets sad, sick or dies.
 */
export function Companion({ mood = 'idle', size = 120, say, name }: Props) {
  const happyEyes = mood === 'cheer';
  return (
    <div className={`companion companion--${mood}`} style={{ ['--size' as string]: `${size}px` }}>
      {say && (
        <p className="companion__say" role="status">
          {say}
        </p>
      )}
      <svg viewBox="0 0 120 120" className="companion__svg" role="img" aria-label={name ?? ''}>
        <g className="companion__body">
          <path
            className="companion__sprout"
            d="M60 22 C 56 10, 62 4, 66 2 C 64 10, 70 14, 60 22 Z"
          />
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
        </g>
      </svg>
    </div>
  );
}
