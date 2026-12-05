import type { ReactNode } from 'react';
import { HudContext, type HudState } from '../../games/shared/hudContext';
import { GameShell } from '../../games/shared/GameShell';

/** Game bar + HUD for non-game activities (practice, placement). */
export function PracticeShell(props: {
  title: string;
  hud: HudState;
  current: number;
  total: number;
  flagged: boolean;
  /** null hides "¡Me cuesta!" (placement). */
  onFlagHard: (() => void) | null;
  onExit(): void;
  children: ReactNode;
}) {
  return (
    <HudContext.Provider value={props.hud}>
      <GameShell
        title={props.title}
        current={props.current}
        total={props.total}
        flagged={props.flagged}
        onFlagHard={props.onFlagHard ?? undefined}
        onExit={props.onExit}
      >
        {props.children}
      </GameShell>
    </HudContext.Provider>
  );
}
