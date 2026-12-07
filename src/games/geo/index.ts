import { createElement } from 'react';
import type { GameProps } from '../types';
import { ShapeGame, type ShapeGameId } from './ShapeGame';

/** The game module's component for one of the two Track F games. */
export function shapeGame(game: ShapeGameId) {
  const Game = (props: GameProps) => createElement(ShapeGame, { ...props, game });
  Game.displayName = `ShapeGame(${game})`;
  return Game;
}
