import { describe, expect, it } from 'vitest';
import { getScrollOffset } from './selectionBox.utils';

describe('getScrollOffset', () => {
  it('keeps the offset while the selection stays inside the window', () => {
    expect(getScrollOffset(2, 0, 3)).toBe(0);
    expect(getScrollOffset(3, 2, 3)).toBe(2);
  });

  it('scrolls down just enough to show the selection', () => {
    expect(getScrollOffset(3, 0, 3)).toBe(1);
  });

  it('scrolls up when the selection goes above the window', () => {
    expect(getScrollOffset(1, 4, 3)).toBe(1);
  });

  it('handles wrapping from the first to the last option and back', () => {
    expect(getScrollOffset(9, 0, 4)).toBe(6);
    expect(getScrollOffset(0, 6, 4)).toBe(0);
  });
});
