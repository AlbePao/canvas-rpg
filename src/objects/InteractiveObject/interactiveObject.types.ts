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
      options?: SelectionOption[];
      addsFlag?: never;
      itemKey?: never;
      battle?: never;
    }
  | {
      options?: never;
      addsFlag?: never;
      itemKey?: never;
      battle: InteractionBattleConfig;
    }
);

export interface InteractionBattleConfig extends BattleConfig {
  addsFlag: string;
}

export interface InteractionContent {
  portraitFrame: number | null;
  text: string[];
  addsFlag: string | null;
  itemKey: string | null;
  options: SelectionOption[];
  battle: InteractionBattleConfig | null;
}
