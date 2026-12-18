import type { TransitionName } from '../../lib/ScreenTransition/screenTransition.types';
import type { Line } from '../../lib/Text';
import type { BaseOption } from '../../types/baseOption';

export interface MenuScreenConfig {
  id: string;
  closeTransition?: TransitionName;
  visibleItems?: number;
}

export interface MenuScreenRow<T extends BaseOption> {
  item: T;
  line: Line;
}
