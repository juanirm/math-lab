import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import type { AttemptInput } from '../../core/attempts';
import { clockTime as T } from '../../core/clock';
import { createRng } from '../../core/rng';
import { readClock, timeUp } from '../../core/strategies';
import type { Problem } from '../../core/types';
import { ProblemCard } from '../../features/practice/ProblemCard';

const base = {
  rng: createRng('time-ui'),
  support: 'numbers' as const,
  helpDelayMs: null,
  // A kid on the keypad still gets choices for times.
  answerMode: 'keypad' as const,
  locale: 'es',
  game: 'boss',
  flagged: false,
  onReplayWatched: vi.fn(),
  onDone: vi.fn(),
};

describe('time in the problem card (bosses, homework, Lo que me cuesta)', () => {
  it('a clock is read by choosing the time in words', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'clk:2:45',
      skill: 'E2',
      prompt: { kind: 'clock', time: T(2, 45), say: 'words' },
      answer: T(2, 45),
      strategy: readClock(T(2, 45)),
      countingGap: 9,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    expect(screen.getByText('¿Qué hora es?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'las 3 menos cuarto' }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: T(2, 45), correct: true }),
    );
  });

  it('an hour off is caught as a slip', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'clk:2:45',
      skill: 'E2',
      prompt: { kind: 'clock', time: T(2, 45), say: 'words' },
      answer: T(2, 45),
      strategy: readClock(T(2, 45)),
      countingGap: 9,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    await user.click(screen.getByRole('button', { name: 'las 4 menos cuarto' }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, misconception: 'hour-off' }),
    );
  });

  it('a clock is set by turning its knob', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'set:3:15',
      skill: 'E2',
      prompt: { kind: 'setClock', time: T(3, 15), from: 'words' },
      answer: T(3, 15),
      strategy: readClock(T(3, 15)),
      countingGap: 3,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    expect(screen.getByText('Pon el reloj a las 3 y cuarto')).toBeTruthy();
    // From 12:00: three hours on, then a quarter.
    for (let i = 0; i < 3; i++)
      await user.click(screen.getByRole('button', { name: 'Adelante 60 minutos' }));
    await user.click(screen.getByRole('button', { name: 'Adelante 15 minutos' }));
    await user.click(screen.getByRole('button', { name: /Ya está/ }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: T(3, 15), correct: true }),
    );
  });

  it('turning back past 12 wraps round the dial', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'set:11:30',
      skill: 'E1',
      prompt: { kind: 'setClock', time: T(11, 30), from: 'words' },
      answer: T(11, 30),
      strategy: readClock(T(11, 30)),
      countingGap: 6,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    await user.click(screen.getByRole('button', { name: 'Atrás 30 minutos' }));
    await user.click(screen.getByRole('button', { name: /Ya está/ }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: T(11, 30), correct: true }),
    );
  });

  it('how long is chosen as hours and minutes', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'd:280-375',
      skill: 'E4',
      prompt: { kind: 'duration', start: T(4, 40), end: T(6, 15) },
      answer: 95,
      strategy: timeUp(T(4, 40), T(6, 15)),
      countingGap: 19,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    await user.click(screen.getByRole('button', { name: '1 h 35 min' }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: 95, correct: true }),
    );
  });
});
