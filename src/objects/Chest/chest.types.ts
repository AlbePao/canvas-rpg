import type { InteractiveObjectConfig } from '../InteractiveObject/interactiveObject.types';
import type { CHEST_STATUSES } from './chest.constants';

export type ChestStatus = (typeof CHEST_STATUSES)[number];

export type ChestConfig = InteractiveObjectConfig & {
  status?: ChestStatus;
  removeAfterLoot?: boolean;
};
