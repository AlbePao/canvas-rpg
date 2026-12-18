import type { GameSettingsKey } from '../../lib/Game/game.types';
import type { Line } from '../../lib/Text';
import type { BaseOption } from '../../types/baseOption';
import type { MENU_SCREEN_GO_BACK_KEY } from '../MenuScreen/menuScreen.constants';

export type SettingItem = BaseOption<SettingItemValue> & {
  readonly options: readonly SettingOption[];
};

export interface SettingOption {
  text: string;
  value: string | boolean | number;
}

export type SettingItemValue = GameSettingsKey | typeof MENU_SCREEN_GO_BACK_KEY;

export interface SettingRow {
  key: SettingItemValue;
  label: Line;
  presets: (SettingOption & { line: Line })[];
  custom?: SettingOption & { line: Line };
}
