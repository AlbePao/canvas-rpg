import {
  GAME_SETTINGS_BATTLE_ANIMATIONS_OPTIONS,
  GAME_SETTINGS_TEXT_SPEED_OPTIONS,
} from '../../lib/Game/game.constants';
import { MENU_SCREEN_GO_BACK_KEY } from '../MenuScreen/menuScreen.constants';
import type { SettingItem } from './settingsMenu.types';

export const SETTINGS_MENU_POSITION = { x: 1, y: 1 } as const;
export const SETTINGS_MENU_OPTION_WIDTH_PADDING = 5;
export const SETTINGS_MENU_WIDTH_PADDING = 128;
export const SETTINGS_MENU_ARROW_OFFSET_X = 64;
export const SETTINGS_MENU_EXTRA_BACKDROP_ROWS = 1;

export const SETTINGS_MENU_ITEMS: SettingItem[] = [
  {
    key: 'battleAnimations',
    text: 'Battle animations',
    selectedIndex: 0,
    options: Object.values(GAME_SETTINGS_BATTLE_ANIMATIONS_OPTIONS),
  },
  {
    key: 'textSpeed',
    text: 'Text speed',
    selectedIndex: 0,
    options: Object.values(GAME_SETTINGS_TEXT_SPEED_OPTIONS),
  },
  { key: MENU_SCREEN_GO_BACK_KEY, text: 'Go back', selectedIndex: 0, options: [] },
] as const;
