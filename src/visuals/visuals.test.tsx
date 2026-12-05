import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../i18n';
import { addendsFill, BeadString, fivesFill, Hands, modeFor, Peekable, TenFrame } from '.';

describe('visual models', () => {
  it('fills by fives and by addends', () => {
    expect(fivesFill(7)).toEqual(['a', 'a', 'a', 'a', 'a', 'b', 'b', null, null, null]);
    expect(addendsFill(8, 2).filter((c) => c === 'b')).toHaveLength(2);
    expect(modeFor('numbers')).toBe('hidden');
  });

  it('ten-frame cells are tappable only with objects', () => {
    const tap = vi.fn();
    const { container, rerender } = render(
      <TenFrame cells={fivesFill(3)} mode="objects" onCellTap={tap} label="frame" />,
    );
    fireEvent.click(container.querySelectorAll('.tenframe__cell')[5]!);
    expect(tap).toHaveBeenCalledWith(5);
    rerender(<TenFrame cells={fivesFill(3)} mode="picture" onCellTap={tap} label="frame" />);
    fireEvent.click(container.querySelectorAll('.tenframe__cell')[6]!);
    expect(tap).toHaveBeenCalledTimes(1);
  });

  it('beads and hands move everything up to the tapped one', () => {
    const change = vi.fn();
    const { container } = render(
      <BeadString value={3} mode="objects" onChange={change} label="b" />,
    );
    fireEvent.click(container.querySelectorAll('.bead')[7]!);
    expect(change).toHaveBeenLastCalledWith(8);
    fireEvent.click(container.querySelectorAll('.bead')[1]!);
    expect(change).toHaveBeenLastCalledWith(1);
    const hands = render(<Hands value={2} mode="objects" onChange={change} label="h" />);
    fireEvent.click(hands.container.querySelectorAll('.hand__finger-hit')[6]!);
    expect(change).toHaveBeenLastCalledWith(7);
  });

  it('hidden models peek on tap and report it', () => {
    const peek = vi.fn();
    render(
      <Peekable mode="hidden" onPeek={peek}>
        <span>inside</span>
      </Peekable>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Ver ayuda/ }));
    expect(peek).toHaveBeenCalledTimes(1);
  });
});
