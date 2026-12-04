import type { TransitionName } from '../../lib/ScreenTransition/screenTransition.types';

export interface MenuScreenConfig {
  id: string;
  closeTransition?: TransitionName;
  visibleItems?: number;
}
