import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import type { AttemptInput } from '../../core/attempts';
import { createRng } from '../../core/rng';
import { countMoney, payBiggest } from '../../core/strategies';
import type { Problem } from '../../core/types';
import { ProblemCard } from '../../features/practice/ProblemCard';

/** Intl writes "2,50 €" with a no-break space before the sign. */
const eur = (text: string) => new RegExp(`^${text.replace(/ €/g, '\\s€')}$`);

const base = {
  rng: createRng('money-ui'),
  support: 'numbers' as const,
  helpDelayMs: null,
  // A kid on the keypad still gets choices for amounts with a comma.
  answerMode: 'keypad' as const,
  locale: 'es',
  game: 'boss',
  flagged: false,
  onReplayWatched: vi.fn(),
  onDone: vi.fn(),
};

describe('money in the problem card (bosses, homework, Lo que me cuesta)', () => {
  it('a purse is counted by choosing an amount written in euros', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'm:1000+200+50',
      skill: 'D3',
      prompt: { kind: 'money', items: [200, 1000, 50] },
      answer: 1250,
      strategy: countMoney([200, 1000, 50]),
      countingGap: 12,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    expect(screen.getByText('¿Cuánto dinero hay?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: eur('12,50 €') }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: 1250, correct: true }),
    );
  });

  it('a price is paid by putting coins on the tray', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'p:370',
      skill: 'D3',
      prompt: { kind: 'pay', price: 370 },
      answer: 370,
      strategy: payBiggest(370, [10, 20, 50, 100, 200, 500]),
      countingGap: 4,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    for (const coin of ['2 €', '1 €', '0,50 €', '0,20 €'])
      await user.click(screen.getByRole('button', { name: eur(`Poner ${coin} en la bandeja`) }));
    await user.click(screen.getByRole('button', { name: /Pagar/ }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: 370, correct: true }),
    );
  });

  it('a coin too many is a missed coin, and a coin can be taken back', async () => {
    const user = userEvent.setup();
    const onAttempt = vi.fn<(a: AttemptInput) => void>();
    const problem: Problem = {
      key: 'p:300',
      skill: 'D2',
      prompt: { kind: 'pay', price: 300 },
      answer: 300,
      strategy: payBiggest(300, [100, 200, 500]),
      countingGap: 2,
    };
    render(<ProblemCard {...base} problem={problem} onAttempt={onAttempt} />);
    const put = (c: string) =>
      user.click(screen.getByRole('button', { name: eur(`Poner ${c} en la bandeja`) }));
    await put('2 €');
    await put('2 €');
    await user.click(screen.getAllByRole('button', { name: eur('Quitar 2 € de la bandeja') })[0]!);
    await put('1 €');
    await put('1 €');
    await user.click(screen.getByRole('button', { name: /Pagar/ }));
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ response: 400, correct: false, misconception: 'missed-coin' }),
    );
  });
});
