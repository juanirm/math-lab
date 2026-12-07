import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import type { AttemptInput } from '../../core/attempts';
import { createRng } from '../../core/rng';
import { convertUnits, readJug, rulerCount } from '../../core/strategies';
import type { Problem } from '../../core/types';
import { ProblemCard } from '../../features/practice/ProblemCard';

const base = {
  rng: createRng('measure-ui'),
  support: 'numbers' as const,
  helpDelayMs: null,
  // A kid on the keypad still gets choices for amounts with a unit.
  answerMode: 'keypad' as const,
  locale: 'es',
  game: 'boss',
  flagged: false,
  onReplayWatched: vi.fn(),
  onDone: vi.fn(),
};
const name = (s: string) => new RegExp(`^${s.replace(' ', '\\s')}$`);

describe('measuring in the problem card (bosses, homework, Lo que me cuesta)', () => {
  it('a ruler is read by choosing the length; the end mark is a named slip', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'r:2-9',
      skill: 'G1',
      prompt: { kind: 'ruler', from: 2, to: 9, size: 15 },
      answer: 7,
      strategy: rulerCount(2, 9),
      countingGap: 7,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    expect(screen.getByText('¿Cuánto mide el lápiz?')).toBeTruthy();
    expect(screen.getByRole('img', { name: '¿Cuánto mide el lápiz?' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: name('9 cm') }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: 9, correct: false, misconception: 'ruler-zero' }),
    );
  });

  it('2 m 35 cm in centimetres', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'cv:length:small:2:35:',
      skill: 'G4',
      prompt: { kind: 'convert', quantity: 'length', to: 'small', big: 2, small: 35 },
      answer: 235,
      strategy: convertUnits('length', 'small', 2, 35),
      countingGap: 2,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    expect(screen.getByText(/¿Cuántos centímetros son 2\sm 35\scm\?/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: name('235 cm') }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: 235, correct: true }),
    );
  });

  it('the jug is drawn with its numbers, and its help never shows the answer', () => {
    const problem: Problem = {
      key: 'j:700/100/1000',
      skill: 'G3',
      prompt: { kind: 'jug', ml: 700, step: 100, label: 500, max: 1000 },
      answer: 700,
      strategy: readJug(700, 100, 500),
      countingGap: 7,
    };
    const { container } = render(
      <ProblemCard
        {...base}
        problem={problem}
        onAttempt={vi.fn()}
        helpDelayMs={0}
        support="picture"
      />,
    );
    expect(screen.getByText('¿Cuánta agua hay en la jarra?')).toBeTruthy();
    // The help lights the 500, but does not count up to 700.
    expect(container.querySelector('.jug__mark.is-lit')).toBeTruthy();
    expect(container.querySelector('.jug__mark.is-counted')).toBeNull();
  });
});
