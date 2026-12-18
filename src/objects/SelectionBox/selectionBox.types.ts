import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { BaseOption } from '../../types/baseOption';
import type { InteractionPayload } from '../InteractiveObject/interactiveObject.types';
import type { SelectionBox } from './SelectionBox';

export type SelectionOption<T extends string = string> = BaseOption<T> & {
  payload?: InteractionPayload;
  exclude?: string[]; // optional flags to exclude the option from selection if story flags are set
  include?: string[]; // optional flags to include the option from selection if story flags are set
};

export interface SelectionBoxConfig<T extends BaseOption = SelectionOption> extends GameObjectConfig {
  /** Options already available when this box is opened. */
  options: T[];
}

export interface SelectionBoxCloseData<K extends string = string> {
  box: SelectionBox<K>;
  option?: SelectionOption<K>;
}
