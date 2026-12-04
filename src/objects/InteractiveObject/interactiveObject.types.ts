import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { BattleConfig } from '../Battle/battle.types';
import type { SelectionOption } from '../SelectionBox/selectionBox.types';

export type InteractiveObjectConfig = GameObjectConfig & {
  // Optional: objects with no dialogue (e.g. Hero) don't need to supply one - InteractiveObject defaults to empty content
  interactionConfig?: InteractionConfig;
};

export interface InteractionConfig {
  portraitFrame?: number | null;
  content: InteractionContentConfig[];
}

export interface InteractionContentConfig {
  text: string[];
  requires?: string[];
  bypass?: string[];
  options?: SelectionOption[];
  addsFlag?: string;
  itemKey?: string;
  response?: string[];
  battle?: InteractionPayload['battle'];
}

export interface InteractionContent {
  portraitFrame: number | null;
  text: string[];
  options: SelectionOption[];
  payload: InteractionPayload;
}

/**
 * InteractionPayload represents the outcome of an interaction or selection:
 * - Single source of truth for "what can happen when an action completes"
 * - Used by both InteractionContent and SelectionOption
 * - Mutually exclusive: exactly ONE of addsFlag, itemKey, battle, or response applies
 */
export interface InteractionPayload {
  response?: string[]; // response from the object when this option is selected
  addsFlag?: string; // optional flag to be added when this option is selected
  itemKey?: string; // optional item to be given to the player when this option is selected
  battle?: BattleConfig & { addsFlag: string }; // optional battle to be started when this property is populated
}
