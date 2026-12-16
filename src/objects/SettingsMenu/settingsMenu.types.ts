import type { GameSettingsKey } from '../../lib/Game/game.types';
import type { BaseOption } from '../../types/baseOption';
import type { MENU_SCREEN_GO_BACK_KEY } from '../MenuScreen/menuScreen.constants';

export type SettingItem = BaseOption<SettingItemValue> & {
  selectedIndex: number; // current selected value index for this option
  options: SettingOption[]; // options for this option item
};

export interface SettingOption {
  text: string;
  value: string | boolean | number;
}

export type SettingItemValue = GameSettingsKey | typeof MENU_SCREEN_GO_BACK_KEY;
