import { StoryFlags } from '../../lib/StoryFlags';
import type { SelectionOption } from './selectionBox.types';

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
