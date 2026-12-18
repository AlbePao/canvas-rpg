import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { userPressDirectionKeys, userPressEnterKeys, userPressExitKeys } from '../../lib/Input/input.utils';
import { createSpriteTextLine, drawTextLine } from '../../lib/Text';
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
import { getCircularIndex } from '../SelectionBox/selectionBox.utils';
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
import type { SettingRow } from './settingsMenu.types';

export class SettingsMenu extends GameObject {
  private readonly _rows: SettingRow[];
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

    this._rows = SETTINGS_MENU_ITEMS.map(({ key, text, options }): SettingRow => {
      const label = createSpriteTextLine(text, this.id);
      const presets = options.map((option) => ({ ...option, line: createSpriteTextLine(option.text, this.id) }));
      if (key === MENU_SCREEN_GO_BACK_KEY) {
        return { key, label, presets };
      }
      const currentValue = Game.settings[key];
      if (presets.some(({ value }) => value === currentValue)) {
        return { key, label, presets };
      }
      const customText = String(currentValue);
      return {
        key,
        label,
        presets,
        custom: { value: currentValue, text: customText, line: createSpriteTextLine(customText, this.id) },
      };
    });

    this._longestOptionTextWidth =
      Math.max(
        ...this._rows.map(({ presets, custom }) =>
          Math.max(0, ...presets.map(({ line }) => line.width), custom?.line.width ?? 0),
        ),
      ) + SETTINGS_MENU_OPTION_WIDTH_PADDING;

    // Calculate menu width and add padding for the indicator, the longest option text, and some spacing
    this._width =
      Math.max(...this._rows.map(({ label }) => label.width)) +
      this._longestOptionTextWidth +
      SETTINGS_MENU_WIDTH_PADDING;

    const height = (this._rows.length + SETTINGS_MENU_EXTRA_BACKDROP_ROWS) * SELECTION_OPTION_HEIGHT;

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
      Events.emit(PAUSE_SUB_MENU_CLOSE, this);
      return;
    }

    if (userPressDirectionKeys('up')) {
      // Move arrow up
      this._currentIndex = getCircularIndex(this._currentIndex, -1, this._rows.length);
    } else if (userPressDirectionKeys('down')) {
      // Move arrow down
      this._currentIndex = getCircularIndex(this._currentIndex, 1, this._rows.length);
    } else if (userPressDirectionKeys('left')) {
      // Set left setting option
      void this._changeOption(-1);
    } else if (userPressDirectionKeys('right')) {
      // Set right setting option
      void this._changeOption(1);
    }
  }

  private async _changeOption(direction: -1 | 1): Promise<void> {
    const { key, presets } = this._getCurrentSetting();

    if (key === MENU_SCREEN_GO_BACK_KEY) {
      return;
    }

    const selectedIndex = presets.findIndex(({ value }) => value === Game.settings[key]);
    const firstPresetIndex = direction === 1 ? 0 : presets.length - 1;
    const nextIndex =
      selectedIndex === -1 ? firstPresetIndex : getCircularIndex(selectedIndex, direction, presets.length);
    const nextOption = presets[nextIndex];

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
      Events.once<TextBox>(
        TEXT_BOX_CLOSE,
        this,
        (closed) => closed === textBox,
        () => {
          this._pendingInputUnlock = true;
        },
      );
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
    this._rows.forEach(({ key, label, presets, custom }, index) => {
      const cursorY = drawPosY + SELECTION_OPTION_HEIGHT * index + SELECTION_INDICATOR_Y_OFFSET;

      drawTextLine(ctx, label.words, drawPosX + SELECTION_INDICATOR_X_OFFSET, cursorY);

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
      const value = Game.settings[key];
      const selected = presets.find((option) => option.value === value) ?? custom;

      if (selected?.value !== value) {
        throw new DOMException(`SettingsMenu: missing option text for "${key}"`, 'InvalidStateError');
      }

      drawTextLine(ctx, selected.line.words, optionX, cursorY);

      if (index === this._currentIndex) {
        // Where to draw the right arrow for the current option
        const rightArrowX = optionX + SELECTION_INDICATOR_X_OFFSET + this._longestOptionTextWidth;
        this._rightArrow.drawImage(ctx, rightArrowX, cursorY);
      }
    });
  }

  private _getCurrentSetting(): SettingRow {
    const setting = this._rows[this._currentIndex];

    if (!setting) {
      throw new RangeError(`SettingsMenu: no setting exists at index ${this._currentIndex}`);
    }

    return setting;
  }
}
