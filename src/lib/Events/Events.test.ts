import { describe, expect, it, vi } from 'vitest';
import { GameObject } from '../GameObject';
import { Events } from './Events';

describe('Events', () => {
  it('delivers events to subscribed callers only', () => {
    const owner = new GameObject({ id: 'owner' });
    const callback = vi.fn();
    Events.on('TEST_EVENT', owner, callback);

    Events.emit('TEST_EVENT', 42);
    Events.emit('OTHER_EVENT', 1);

    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith(42);
    Events.unsubscribe(owner);
  });

  it('removes a single listener with off()', () => {
    const owner = new GameObject({ id: 'owner' });
    const removed = vi.fn();
    const kept = vi.fn();
    const id = Events.on('TEST_EVENT', owner, removed);
    Events.on('TEST_EVENT', owner, kept);

    Events.off(id);
    Events.emit('TEST_EVENT');

    expect(removed).not.toHaveBeenCalled();
    expect(kept).toHaveBeenCalledOnce();
    Events.unsubscribe(owner);
  });

  it('removes every listener of a destroyed object', () => {
    const parent = new GameObject({ id: 'parent' });
    const child = new GameObject({ id: 'child' });
    const callback = vi.fn();
    parent.addChild(child);
    Events.on('TEST_EVENT', child, callback);

    child.destroy();
    Events.emit('TEST_EVENT');

    expect(callback).not.toHaveBeenCalled();
  });

  it('lets a callback unsubscribe itself while the event is being emitted', () => {
    const owner = new GameObject({ id: 'owner' });
    const second = vi.fn();
    const id = Events.on('TEST_EVENT', owner, () => {
      Events.off(id);
    });
    Events.on('TEST_EVENT', owner, second);

    Events.emit('TEST_EVENT');
    Events.emit('TEST_EVENT');

    expect(second).toHaveBeenCalledTimes(2);
    Events.unsubscribe(owner);
  });

  it('waits for the matching event and unsubscribes before a nested emission', () => {
    const owner = new GameObject({ id: 'owner' });
    const target = new GameObject({ id: 'target' });
    const callback = vi.fn(() => {
      Events.emit('CLOSE', target);
    });
    Events.once<GameObject>('CLOSE', owner, (closed) => closed === target, callback);

    Events.emit('CLOSE', owner);
    expect(callback).not.toHaveBeenCalled();
    Events.emit('CLOSE', target);
    expect(callback).toHaveBeenCalledExactlyOnceWith(target);
    owner.destroy();
  });
});
