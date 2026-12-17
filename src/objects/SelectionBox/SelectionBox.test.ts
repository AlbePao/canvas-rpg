import { describe, expect, it } from 'vitest';
import { StoryFlags } from '../../lib/StoryFlags';
import type { SelectionOption } from './selectionBox.types';
import { getAvailableSelectionOptions } from './selectionBox.utils';

describe('getAvailableSelectionOptions', () => {
  it('keeps unconditional options and filters include and exclude flags', () => {
    StoryFlags.add('selection-option-included');
    StoryFlags.add('selection-option-excluded');

    const options: SelectionOption[] = [
      { key: 'unconditional', text: 'Always available' },
      { key: 'included', text: 'Included', include: ['selection-option-included'] },
      { key: 'missing', text: 'Missing flag', include: ['selection-option-missing'] },
      { key: 'excluded', text: 'Excluded', exclude: ['selection-option-excluded'] },
    ];

    expect(getAvailableSelectionOptions(options).map(({ key }) => key)).toEqual(['unconditional', 'included']);
  });

  it('requires at least one included flag and excludes options with any matching excluded flag', () => {
    StoryFlags.add('selection-option-one-of-many');
    StoryFlags.add('selection-option-one-of-excluded');

    const options: SelectionOption[] = [
      {
        key: 'included-any',
        text: 'Included by any flag',
        include: ['selection-option-missing', 'selection-option-one-of-many'],
      },
      {
        key: 'excluded-any',
        text: 'Excluded by any flag',
        exclude: ['selection-option-missing', 'selection-option-one-of-excluded'],
      },
      { key: 'not-included', text: 'Not included', include: ['selection-option-missing'] },
    ];

    expect(getAvailableSelectionOptions(options).map(({ key }) => key)).toEqual(['included-any']);
  });
});
