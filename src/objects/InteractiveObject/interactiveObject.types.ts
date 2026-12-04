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

export type InteractionContentConfig = {
  text: string[];
  requires?: string[];
  bypass?: string[];
} & (
  | {
      options?: never;
      addsFlag?: string;
      itemKey?: string;
      battle?: never;
    }
  | {
      options: SelectionOption[];
      addsFlag?: never;
      itemKey?: never;
      battle?: never;
    }
  | {
      options?: never;
      addsFlag?: never;
      itemKey?: never;
      battle: BattleConfig;
    }
);

export interface InteractionContent {
  portraitFrame: number | null;
  text: string[];
  options: SelectionOption[];
  payload: InteractionPayload;
}

export interface InteractionPayload {
  response?: string[]; // response from the object when this option is selected
  addsFlag?: string; // optional flag to be added when this option is selected
  itemKey?: string; // optional item to be given to the player when this option is selected
  battle?: BattleConfig; // optional battle to be started when this property is populated
}
