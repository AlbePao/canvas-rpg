import { StoryFlags } from '../../lib/StoryFlags';
import type { SelectionOption } from './selectionBox.types';

export function isSelectionBoxOption(option: unknown): option is SelectionOption {
  return typeof option === 'object' && option !== null && ('exclude' in option || 'include' in option);
}

export function getAvailableSelectionOptions<K extends string>(options: SelectionOption<K>[]): SelectionOption<K>[] {
  return options.filter((option) => {
    if (!isSelectionBoxOption(option)) {
      return true;
    }

    const { exclude, include } = option;
    return (
      (exclude?.every((flag) => !StoryFlags.has(flag)) ?? true) &&
      (include?.some((flag) => StoryFlags.has(flag)) ?? true)
    );
  });
}
