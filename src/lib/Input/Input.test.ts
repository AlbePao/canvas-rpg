import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Events } from '../Events';
import { Game } from '../Game';
import { GameObject } from '../GameObject';
import { DIRECTION_TAP, HOLD_THRESHOLD } from './input.constants';
import { getDirectionFromCode, userPressDirectionKeys } from './input.utils';

describe('input utilities', () => {
  it('maps supported key codes to directions and ignores other keys', () => {
    expect(getDirectionFromCode('ArrowUp')).toBe('up');
    expect(getDirectionFromCode('KeyD')).toBe('right');
    expect(getDirectionFromCode('Space')).toBeNull();
  });
});

describe('Input', () => {
  const input = Game.input;

  beforeEach(() => {
    Events.clear();
  });

  afterEach(() => {
    window.dispatchEvent(new Event('blur'));
    Events.clear();
    vi.restoreAllMocks();
  });

  afterAll(() => {
    input.destroy();
  });

  it('tracks a key press once and clears just-pressed state on update', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));

    expect(input.getActionJustPressed('Space')).toBe(true);

    input.update();

    expect(input.getActionJustPressed('Space')).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', repeat: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    expect(input.getActionJustPressed('Space')).toBe(false);

    document.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    expect(input.getActionJustPressed('Space')).toBe(true);
  });

  it('emits a direction tap for a short press but not a held direction', () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const owner = new GameObject({ id: 'input-listener' });
    const onTap = vi.fn<(direction: string) => void>();
    Events.on(DIRECTION_TAP, owner, onTap);

    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    now += HOLD_THRESHOLD - 1;
    document.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' }));
    expect(onTap).toHaveBeenLastCalledWith('up');

    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
    now += HOLD_THRESHOLD;
    input.update();
    expect(input.direction).toBe('right');
    document.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' }));
    expect(onTap).toHaveBeenCalledOnce();
    expect(input.direction).toBeNull();

    owner.destroy();
  });

  it('clears pressed and held keys when the window loses focus', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }));
    now.mockReturnValue(1000 + HOLD_THRESHOLD);
    input.update();
    expect(input.direction).toBe('left');

    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    window.dispatchEvent(new Event('blur'));

    expect(input.getActionJustPressed('Space')).toBe(false);
    expect(input.direction).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }));
    expect(input.getActionJustPressed('ArrowLeft')).toBe(true);
  });

  it.each(['ArrowUp', 'KeyW'])('recognizes %s as a new up action', (code) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { code }));
    expect(userPressDirectionKeys('up')).toBe(true);
    input.update();
    expect(userPressDirectionKeys('up')).toBe(false);
  });

  it('keeps walking while a second key for the same direction is still held', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    now.mockReturnValue(1000 + HOLD_THRESHOLD);
    input.update();
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
    document.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' }));

    expect(input.direction).toBe('up');
    document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
    expect(input.direction).toBeNull();
  });
});
