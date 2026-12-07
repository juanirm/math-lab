import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { moneyGame } from '../money';

/**
 * El Mercadillo (DESIGN §4.3, D1–D3): a market stall. Count what is in the
 * purse, biggest first, and pay prices exactly with coins and notes; then
 * the same with cents. Original design.
 */
export const mercadillo: GameModule = {
  id: 'mercadillo',
  title: 'mercadillo.title',
  strategies: ['count-money', 'pay-biggest'],
  levels: [
    { id: 'coins', skill: 'D1', params: GENERATORS.D1.levels[0] },
    { id: 'notes', skill: 'D1', params: GENERATORS.D1.levels[1] },
    { id: 'notesBig', skill: 'D1', params: GENERATORS.D1.levels[2] },
    { id: 'pay10', skill: 'D2', params: GENERATORS.D2.levels[0] },
    { id: 'pay50', skill: 'D2', params: GENERATORS.D2.levels[1] },
    { id: 'pay100', skill: 'D2', params: GENERATORS.D2.levels[2] },
    { id: 'cents', skill: 'D3', params: GENERATORS.D3.levels[0] },
    { id: 'centsAll', skill: 'D3', params: GENERATORS.D3.levels[1] },
    { id: 'eurosCents', skill: 'D3', params: GENERATORS.D3.levels[2] },
    { id: 'payCents', skill: 'D3', params: GENERATORS.D3.levels[3] },
  ],
  Component: moneyGame('mercadillo'),
};
