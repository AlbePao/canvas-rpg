import { describe, expect, it } from 'vitest';
import type { InteractionContentConfig } from '../../objects/InteractiveObject/interactiveObject.types';
import { StoryFlags } from './StoryFlags';

describe('StoryFlags', () => {
  it('adds flags once and exposes a copy of the active flags', () => {
    const flag = 'story-flags-test';
    StoryFlags.add(flag);
    StoryFlags.add(flag);
    const flags = StoryFlags.flags;
    flags.push('external-mutation');

    expect(StoryFlags.has(flag)).toBe(true);
    expect(StoryFlags.has('external-mutation')).toBe(false);
    expect(StoryFlags.flags.filter((value) => value === flag)).toHaveLength(1);
  });

  it('selects the first scenario with all required flags and no bypass flags', () => {
    const requiredFlag = 'scenario-requires-test';
    const bypassFlag = 'scenario-bypass-test';
    const matchingScenario: InteractionContentConfig = { text: ['matched'], requires: [requiredFlag] };
    const scenarios: InteractionContentConfig[] = [
      { text: ['not yet'], requires: ['missing-scenario-flag'] },
      { text: ['already handled'], bypass: [bypassFlag] },
      matchingScenario,
      { text: ['later match'] },
    ];

    StoryFlags.add(requiredFlag);
    StoryFlags.add(bypassFlag);

    expect(StoryFlags.getRelevantScenario(scenarios)).toBe(matchingScenario);
    expect(StoryFlags.getRelevantScenario([{ text: ['blocked'], requires: ['missing-scenario-flag'] }])).toBeNull();
  });
});
