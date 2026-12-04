import type { ProgressData } from '../../lib/Progress/progress.types';
import type { BaseOption } from '../../types/baseOption';

export interface TitleScreenConfig {
  saveFile: ProgressData | null;
}

export type TitleScreenOption = BaseOption<TitleScreenOptionValue>;

export type TitleScreenOptionValue = 'newGame' | 'loadGame';
