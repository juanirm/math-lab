import { createElement } from 'react';
import type { GameProps } from '../types';
import { TimeGame, type TimeGameId } from './TimeGame';

/** The game module's component for one of the two Track E games. */
export function timeGame(game: TimeGameId) {
  const Game = (props: GameProps) => createElement(TimeGame, { ...props, game });
  Game.displayName = `TimeGame(${game})`;
  return Game;
}
