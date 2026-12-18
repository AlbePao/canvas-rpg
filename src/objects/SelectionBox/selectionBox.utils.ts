import { StoryFlags } from '../../lib/StoryFlags';
import type { SelectionOption } from './selectionBox.types';

export function getCircularIndex(index: number, direction: -1 | 1, count: number): number {
  if (count < 1) {
    throw new RangeError('Cannot navigate an empty list');
  }
  return (index + direction + count) % count;
}

/**
 * Returns the index of the first visible option so that `currentIndex` stays inside
 * the viewport of `visibleCount` options, scrolling as little as possible.
 */
export function getScrollOffset(currentIndex: number, currentOffset: number, visibleCount: number): number {
  if (currentIndex < currentOffset) {
    return currentIndex;
  }

  if (currentIndex >= currentOffset + visibleCount) {
    return currentIndex - visibleCount + 1;
  }

  return currentOffset;
}

export function getAvailableSelectionOptions<K extends string>(options: SelectionOption<K>[]): SelectionOption<K>[] {
  return options.filter((option) => {
    const { exclude, include } = option;

    return (
      (exclude?.every((flag) => !StoryFlags.has(flag)) ?? true) &&
      (include?.some((flag) => StoryFlags.has(flag)) ?? true)
    );
  });
}
