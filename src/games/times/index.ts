import { createElement } from 'react';
import type { GameProps } from '../types';
import { TimesGame, type TimesGameId } from './TimesGame';

/** The game module's component for one of the three Track C games. */
export function timesGame(game: TimesGameId) {
  const Game = (props: GameProps) => createElement(TimesGame, { ...props, game });
  Game.displayName = `TimesGame(${game})`;
  return Game;
}
