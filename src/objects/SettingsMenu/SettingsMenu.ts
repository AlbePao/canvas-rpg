import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import type { GameSettingsKey } from '../../lib/Game/game.types';
import { GameObject } from '../../lib/GameObject';
import { userPressDirectionKeys, userPressEnterKeys, userPressExitKeys } from '../../lib/Input/input.utils';
import { calculateTextWidth, createSpriteTextLines, drawTextLine, type Line } from '../../lib/Text';
import { ArrowIndicator } from '../ArrowIndicator';
import { BoxBackdrop } from '../BoxBackdrop';
import { MENU_SCREEN_GO_BACK_KEY } from '../MenuScreen/menuScreen.constants';
import { PAUSE_SUB_MENU_CLOSE } from '../PauseMenu/pauseMenu.constants';
import {
  SELECTION_INDICATOR_OFFSET,
  SELECTION_INDICATOR_X_OFFSET,
  SELECTION_INDICATOR_Y_OFFSET,
  SELECTION_OPTION_HEIGHT,
} from '../SelectionBox/selectionBox.constants';
import { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import {
  SETTINGS_MENU_ARROW_OFFSET_X,
  SETTINGS_MENU_EXTRA_BACKDROP_ROWS,
  SETTINGS_MENU_ITEMS,
  SETTINGS_MENU_OPTION_WIDTH_PADDING,
  SETTINGS_MENU_POSITION,
  SETTINGS_MENU_WIDTH_PADDING,
} from './settingsMenu.constants';

export class SettingsMenu extends GameObject {
  private readonly _settingsList = SETTINGS_MENU_ITEMS;
  private readonly _settingsListLines: Line[];
  private readonly _optionsTextCache = new Map<string, Line>();
  private _currentIndex = 0;
  private _isSaving = false;
  private _pendingInputUnlock = false;
  private readonly _width: number;
  private readonly _longestOptionTextWidth: number;

  private readonly _backdrop = new BoxBackdrop({
    id: `${this.id}-settings-box-backdrop`,
    width: 0,
    height: 0,
  });
  private readonly _indicator = new ArrowIndicator({
    id: `${this.id}-arrow-indicator`,
    direction: 'right',
  });
  private readonly _leftArrow = new ArrowIndicator({
    id: 'settings-left-arrow',
    direction: 'left',
  });
  private readonly _rightArrow = new ArrowIndicator({
    id: 'settings-right-arrow',
    direction: 'right',
  });

  constructor() {
    // The x and y position are related to PauseMenu position
    super({
      id: 'settings-box',
      x: SETTINGS_MENU_POSITION.x,
      y: SETTINGS_MENU_POSITION.y,
    });

    // Draw on top layer
    this.drawLayer = 'hud';

    this._settingsListLines = createSpriteTextLines(
      this._settingsList.map(({ text }) => text),
      this.id,
    );

    let maxOptionWidth = 0;

    for (const { key, options } of this._settingsList) {
      if (key === MENU_SCREEN_GO_BACK_KEY) {
        continue;
      }

      options.forEach(({ text }, index) => {
        this._cacheOptionLine(`${key}_${index}`, text);
      });

      const currentValue = Game.settings[key];
      const currentValueText = String(currentValue);
      const hasPreset = options.some(({ value }) => value === currentValue);
      if (!hasPreset) {
        this._cacheOptionLine(`${key}_custom`, currentValueText);
      }

      const longestForSetting =
        options.reduce(
          (max, { text }) => Math.max(max, calculateTextWidth(text)),
          hasPreset ? 0 : calculateTextWidth(currentValueText),
        ) + SETTINGS_MENU_OPTION_WIDTH_PADDING;

      maxOptionWidth = Math.max(maxOptionWidth, longestForSetting);
    }

    this._longestOptionTextWidth = maxOptionWidth;

    // Calculate menu width and add padding for the indicator, the longest option text, and some spacing
    this._width =
      Math.max(...this._settingsList.map(({ text }) => calculateTextWidth(text))) +
      this._longestOptionTextWidth +
      SETTINGS_MENU_WIDTH_PADDING;

    const height = (this._settingsList.length + SETTINGS_MENU_EXTRA_BACKDROP_ROWS) * SELECTION_OPTION_HEIGHT;

    // Set backdrop size according to its item text size
    this._backdrop.updateSize(this._width, height);
  }

  override step(_delta: number): void {
    if (this._pendingInputUnlock) {
      this._pendingInputUnlock = false;
      this._isSaving = false;
      return;
    }
    if (this._isSaving) {
      return;
    }

    const { key } = this._getCurrentSetting();

    const isCloseAction = userPressExitKeys() || (userPressEnterKeys() && key === MENU_SCREEN_GO_BACK_KEY);

    // Close menu if player presses Q key or selects "go back" while it's open
    if (isCloseAction) {
      Events.emit(PAUSE_SUB_MENU_CLOSE);
      return;
    }

    if (userPressDirectionKeys('up')) {
      // Move arrow up
      this._currentIndex = (this._currentIndex - 1 + this._settingsList.length) % this._settingsList.length;
    } else if (userPressDirectionKeys('down')) {
      // Move arrow down
      this._currentIndex = (this._currentIndex + 1) % this._settingsList.length;
    } else if (userPressDirectionKeys('left')) {
      // Set left setting option
      void this._changeOption(-1);
    } else if (userPressDirectionKeys('right')) {
      // Set right setting option
      void this._changeOption(1);
    }
  }

  private async _changeOption(direction: -1 | 1): Promise<void> {
    const { key, options } = this._getCurrentSetting();

    if (key === MENU_SCREEN_GO_BACK_KEY) {
      return;
    }

    const selectedIndex = this._getSelectedIndex(key, options);
    const firstPresetIndex = direction === 1 ? 0 : options.length - 1;
    const nextIndex =
      selectedIndex === -1 ? firstPresetIndex : (selectedIndex + direction + options.length) % options.length;
    const nextOption = options[nextIndex];

    if (!nextOption) {
      throw new RangeError(`SettingsMenu: no option exists at index ${nextIndex} for "${key}"`);
    }

    const { value } = nextOption;
    this._isSaving = true;

    try {
      await Game.updateSetting(key, value);
      this._isSaving = false;
    } catch (error) {
      console.error('SettingsMenu: failed to save setting.', error);
      const textBox = new TextBox({ id: 'settings-save-error', text: ['Could not save setting.'] });
      const endingSub = Events.on<TextBox>(TEXT_BOX_CLOSE, this, (closedTextBox) => {
        if (closedTextBox === textBox) {
          this._pendingInputUnlock = true;
          Events.off(endingSub);
        }
      });
      Events.emit(TEXT_BOX_OPEN, textBox);
    }
  }

  override drawImage(ctx: CanvasRenderingContext2D, drawPosX: number, drawPosY: number): void {
    // Draw the backdrop
    this._backdrop.drawImage(ctx, drawPosX, drawPosY);

    // Draw the indicator
    this._indicator.drawImage(
      ctx,
      drawPosX + SELECTION_INDICATOR_OFFSET,
      drawPosY + SELECTION_INDICATOR_Y_OFFSET + SELECTION_OPTION_HEIGHT * this._currentIndex,
    );

    // Draw options text lines
    this._settingsListLines.forEach((line, index) => {
      const cursorY = drawPosY + SELECTION_OPTION_HEIGHT * index + SELECTION_INDICATOR_Y_OFFSET;

      drawTextLine(ctx, line.words, drawPosX + SELECTION_INDICATOR_X_OFFSET, cursorY);

      const setting = this._settingsList[index];

      if (!setting) {
        throw new RangeError(`SettingsMenu: no setting exists at index ${index}`);
      }

      const { key, options } = setting;

      if (key === MENU_SCREEN_GO_BACK_KEY) {
        return;
      }

      // Where to draw the left arrow for the current option
      let optionX = drawPosX + this._width - this._longestOptionTextWidth - SETTINGS_MENU_ARROW_OFFSET_X;

      if (index === this._currentIndex) {
        // Draw left arrow for the current selected option
        this._leftArrow.drawImage(ctx, optionX, cursorY);
      }

      // Now draw the current selected option value for this setting item
      optionX += SELECTION_INDICATOR_X_OFFSET;
      const selectedIndex = this._getSelectedIndex(key, options);
      const cacheKey = selectedIndex === -1 ? `${key}_custom` : `${key}_${selectedIndex}`;
      const cachedLine = this._optionsTextCache.get(cacheKey);

      if (!cachedLine) {
        throw new DOMException(`SettingsMenu: missing cached option text for "${cacheKey}"`, 'InvalidStateError');
      }

      drawTextLine(ctx, cachedLine.words, optionX, cursorY);

      if (index === this._currentIndex) {
        // Where to draw the right arrow for the current option
        const rightArrowX = optionX + SELECTION_INDICATOR_X_OFFSET + this._longestOptionTextWidth;
        this._rightArrow.drawImage(ctx, rightArrowX, cursorY);
      }
    });
  }

  private _getSelectedIndex(key: GameSettingsKey, options: (typeof this._settingsList)[number]['options']): number {
    return options.findIndex(({ value }) => value === Game.settings[key]);
  }

  private _cacheOptionLine(key: string, text: string): void {
    const [line] = createSpriteTextLines([text], key);
    if (!line) {
      throw new RangeError(`SettingsMenu: no text line was created for "${key}"`);
    }
    this._optionsTextCache.set(key, line);
  }

  private _getCurrentSetting(): (typeof this._settingsList)[number] {
    const setting = this._settingsList[this._currentIndex];

    if (!setting) {
      throw new RangeError(`SettingsMenu: no setting exists at index ${this._currentIndex}`);
    }

    return setting;
  }
}
