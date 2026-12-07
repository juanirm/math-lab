import { createElement } from 'react';
import type { GameProps } from '../types';
import { MoneyGame, type MoneyGameId } from './MoneyGame';

/** The game module's component for one of the two Track D games. */
export function moneyGame(game: MoneyGameId) {
  const Game = (props: GameProps) => createElement(MoneyGame, { ...props, game });
  Game.displayName = `MoneyGame(${game})`;
  return Game;
}
