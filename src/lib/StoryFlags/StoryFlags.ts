import type { InteractionContentConfig } from '../../objects/InteractiveObject/interactiveObject.types';

function createStoryFlags(): Readonly<{
  flags: string[];
  add: (flag: string) => void;
  has: (flag: string) => boolean;
  getRelevantScenario: (scenarios: InteractionContentConfig[]) => InteractionContentConfig | null;
}> {
  const flags = new Map<string, boolean>();

  return {
    get flags(): string[] {
      return [...flags.keys()];
    },

    add(flag: string): void {
      flags.set(flag, true);
    },

    has(flag: string): boolean {
      return flags.has(flag);
    },

    getRelevantScenario(scenarios: InteractionContentConfig[]): InteractionContentConfig | null {
      return (
        scenarios.find((scenario) => {
          // Disqualify when any bypass flags are present
          const bypassFlags = scenario.bypass ?? [];
          for (const thisFlag of bypassFlags) {
            if (flags.has(thisFlag)) {
              return false;
            }
          }

          // Disqualify if we find a missing required flag
          const requiredFlags = scenario.requires ?? [];
          for (const thisFlag of requiredFlags) {
            if (!flags.has(thisFlag)) {
              return false;
            }
          }

          // If we made this far, the scenario is relevant
          return true;
        }) ?? null
      );
    },
  } as const;
}

export const StoryFlags = createStoryFlags();
