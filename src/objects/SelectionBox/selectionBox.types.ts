import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { BaseOption } from '../../types/baseOption';
import type { InteractionPayload } from '../InteractiveObject/interactiveObject.types';

export type SelectionOption<T extends string = string> = BaseOption<T> & {
  payload?: InteractionPayload;
  exclude?: string[]; // optional flags to exclude the option from selection if story flags are set
  include?: string[]; // optional flags to include the option from selection if story flags are set
};

export interface SelectionBoxConfig<T extends BaseOption = SelectionOption> extends GameObjectConfig {
  options: T[];
}
