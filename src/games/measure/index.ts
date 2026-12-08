import { createElement } from 'react';
import type { GameProps } from '../types';
import { MeasureGame, type MeasureGameId } from './MeasureGame';

/** The game module's component for one of the two Track G games. */
export function measureGame(game: MeasureGameId) {
  const Game = (props: GameProps) => createElement(MeasureGame, { ...props, game });
  Game.displayName = `MeasureGame(${game})`;
  return Game;
}
