import type { ReactNode } from 'react';
import type { CreatureId } from '../../core/creatures';

/**
 * The ten creatures (backlog item 1). All share one round body, face and
 * feet, so moods, growth and worn clothes work the same for every one; each
 * adds its own parts and colours. Original designs.
 */
export interface CreatureArt {
  skin: string;
  belly: string;
  /** Gills, spikes, horns, inner ears… */
  accent: string;
  /** Drawn behind the body. */
  back?: ReactNode;
  /** Drawn on top of the head; hidden under a hat. */
  top?: (stage: number) => ReactNode;
  /** Drawn in front of the body, before the face. */
  front?: ReactNode;
  /** Arms: sea fins, little paws, or wings. */
  arms: 'fins' | 'paws' | 'wings';
  feet: 'feet' | 'tentacles';
  /** A beak instead of the mouth. */
  beak?: boolean;
}

const mirror = (node: (flip: boolean) => ReactNode) => (
  <>
    {node(false)}
    <g transform="translate(120 0) scale(-1 1)">{node(true)}</g>
  </>
);

/** Spikes around the top of the body, for the hedgehog. */
function spikes(): string {
  const pts: string[] = [];
  const n = 13;
  for (let k = 0; k <= n; k++) {
    const a = Math.PI * (1.02 + (0.96 * k) / n);
    const r = k % 2 ? 54 : 40;
    pts.push(`${(60 + Math.cos(a) * r).toFixed(1)},${(66 + Math.sin(a) * r * 0.95).toFixed(1)}`);
  }
  return pts.join(' ');
}

const sprout = (stage: number) => (
  <>
    <path className="companion__sprout" d="M60 22 C 56 10, 62 4, 66 2 C 64 10, 70 14, 60 22 Z" />
    {stage >= 1 && (
      <path className="companion__sprout" d="M60 22 C 64 12, 56 8, 50 6 C 54 12, 50 16, 60 22 Z" />
    )}
  </>
);

export const CREATURES: Record<CreatureId, CreatureArt> = {
  lumi: {
    skin: '#cc79a7',
    belly: '#f0d3e3',
    accent: '#009e73',
    top: sprout,
    arms: 'fins',
    feet: 'feet',
  },
  axo: {
    skin: '#f4a6c1',
    belly: '#fde3ec',
    accent: '#e0607e',
    back: mirror(() => (
      <g className="companion__part">
        <ellipse cx="16" cy="42" rx="11" ry="4.5" transform="rotate(-28 16 42)" />
        <ellipse cx="12" cy="54" rx="11" ry="4.5" />
        <ellipse cx="16" cy="66" rx="11" ry="4.5" transform="rotate(28 16 66)" />
      </g>
    )),
    arms: 'paws',
    feet: 'feet',
  },
  whale: {
    skin: '#56b4e9',
    belly: '#d9effb',
    accent: '#8fd0f0',
    back: <path className="companion__skin-part" d="M94 88 L116 72 L110 88 L118 100 Z" />,
    top: () => (
      <g className="companion__water">
        <path d="M60 26 C 60 18, 60 14, 60 10" />
        <circle cx="52" cy="10" r="3.5" />
        <circle cx="60" cy="5" r="4" />
        <circle cx="68" cy="10" r="3.5" />
      </g>
    ),
    arms: 'fins',
    feet: 'feet',
  },
  octo: {
    skin: '#e8743b',
    belly: '#fbd9c4',
    accent: '#ffd1b3',
    front: (
      <g className="companion__spots-fixed">
        <circle cx="40" cy="36" r="4" />
        <circle cx="80" cy="38" r="3" />
        <circle cx="70" cy="30" r="2.5" />
      </g>
    ),
    arms: 'fins',
    feet: 'tentacles',
  },
  fox: {
    skin: '#e69f00',
    belly: '#fff3dc',
    accent: '#fff3dc',
    back: (
      <>
        <ellipse
          className="companion__skin-part"
          cx="104"
          cy="92"
          rx="18"
          ry="9"
          transform="rotate(-35 104 92)"
        />
        <ellipse className="companion__part" cx="116" cy="82" rx="6" ry="5" />
        {mirror(() => (
          <>
            <path className="companion__skin-part" d="M28 44 L24 10 L54 32 Z" />
            <path className="companion__part" d="M32 38 L30 20 L46 32 Z" />
          </>
        ))}
      </>
    ),
    arms: 'paws',
    feet: 'feet',
  },
  bear: {
    skin: '#a0703c',
    belly: '#e8cfa9',
    accent: '#e8cfa9',
    back: mirror(() => (
      <>
        <circle className="companion__skin-part" cx="30" cy="32" r="13" />
        <circle className="companion__part" cx="30" cy="32" r="6.5" />
      </>
    )),
    arms: 'paws',
    feet: 'feet',
  },
  hedgehog: {
    skin: '#c9a27e',
    belly: '#f1dcc3',
    accent: '#5b4636',
    back: <polygon className="companion__part" points={spikes()} />,
    arms: 'paws',
    feet: 'feet',
  },
  chick: {
    skin: '#f0e442',
    belly: '#fff9c4',
    accent: '#e69f00',
    top: () => (
      <g className="companion__tuft">
        <path d="M56 28 q-4 -10 2 -14" />
        <path d="M60 27 q0 -12 6 -16" />
        <path d="M64 28 q4 -8 10 -9" />
      </g>
    ),
    arms: 'wings',
    feet: 'feet',
    beak: true,
  },
  owlet: {
    skin: '#b08a64',
    belly: '#efe0cc',
    accent: '#efe0cc',
    back: mirror(() => <path className="companion__skin-part" d="M32 36 L28 12 L48 28 Z" />),
    front: (
      <g className="companion__part">
        <circle cx="46" cy="58" r="15" />
        <circle cx="74" cy="58" r="15" />
      </g>
    ),
    arms: 'wings',
    feet: 'feet',
    beak: true,
  },
  dragon: {
    skin: '#009e73',
    belly: '#c8ecdc',
    accent: '#f0e442',
    back: (
      <>
        {mirror(() => (
          <path className="companion__wing" d="M26 58 L0 38 L8 56 L-2 66 L12 70 L4 80 L24 76 Z" />
        ))}
        <path className="companion__tail" d="M92 96 q22 6 26 -12" />
        <path className="companion__part" d="M114 80 l8 -6 -2 10 z" />
      </>
    ),
    top: () =>
      mirror(() => <path className="companion__part" d="M44 32 q-8 -12 -4 -22 q4 10 12 18 z" />),
    arms: 'paws',
    feet: 'feet',
  },
};
