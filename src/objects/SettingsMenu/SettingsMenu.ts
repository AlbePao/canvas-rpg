import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { fromGridSize, toGridSize } from '../../lib/Game/game.utils';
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
  private readonly _settingsListLines: Line[] = [];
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

    for (const { key, options } of this._settingsList.filter(({ key }) => key !== MENU_SCREEN_GO_BACK_KEY)) {
      options.forEach(({ text }, index) => {
        const lines = createSpriteTextLines([text], key);
        const line = lines[0];

        if (!line) {
          throw new RangeError(`SettingsMenu: no text line was created for "${key}" option ${index}`);
        }

        this._optionsTextCache.set(`${key}_${index}`, line);
      });

      const longestForSetting =
        options.reduce((max, { text }) => Math.max(max, calculateTextWidth(text)), 0) +
        SETTINGS_MENU_OPTION_WIDTH_PADDING;

      maxOptionWidth = Math.max(maxOptionWidth, longestForSetting);
    }

    this._longestOptionTextWidth = maxOptionWidth;

    // Calculate menu width and add padding for the indicator, the longest option text, and some spacing
    this._width =
      Math.max(...this._settingsList.map(({ text }) => calculateTextWidth(text))) +
      this._longestOptionTextWidth +
      SETTINGS_MENU_WIDTH_PADDING;

    const height = toGridSize(this._settingsList.length + SETTINGS_MENU_EXTRA_BACKDROP_ROWS);

    // Set backdrop size according to its item text size
    this._backdrop.updateSize(fromGridSize(this._width), fromGridSize(height));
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
    const currentSetting = this._getCurrentSetting();
    const { key, selectedIndex, options } = currentSetting;

    if (key === MENU_SCREEN_GO_BACK_KEY) {
      return;
    }

    const nextIndex = (selectedIndex + direction + options.length) % options.length;
    const nextOption = options[nextIndex];

    if (!nextOption) {
      throw new RangeError(`SettingsMenu: no option exists at index ${nextIndex} for "${key}"`);
    }

    const { value } = nextOption;
    this._isSaving = true;

    try {
      await Game.updateSetting(key, value);
      currentSetting.selectedIndex = nextIndex;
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
      drawPosY + SELECTION_INDICATOR_Y_OFFSET + toGridSize(this._currentIndex),
    );

    // Draw options text lines
    this._settingsListLines.forEach((line, index) => {
      const cursorY = drawPosY + toGridSize(index) + SELECTION_INDICATOR_Y_OFFSET;

      drawTextLine(ctx, line.words, drawPosX + SELECTION_INDICATOR_X_OFFSET, cursorY);

      const setting = this._settingsList[index];

      if (!setting) {
        throw new RangeError(`SettingsMenu: no setting exists at index ${index}`);
      }

      const { key, selectedIndex } = setting;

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
      const cachedLine = this._optionsTextCache.get(`${key}_${selectedIndex}`);

      if (!cachedLine) {
        throw new DOMException(
          `SettingsMenu: missing cached option text for "${key}_${selectedIndex}"`,
          'InvalidStateError',
        );
      }

      const optionTextWidth = drawTextLine(ctx, cachedLine.words, optionX, cursorY);
      optionX += optionTextWidth + SELECTION_INDICATOR_X_OFFSET;

      if (index === this._currentIndex) {
        // Where to draw the right arrow for the current option
        const rightArrowX = optionX + this._longestOptionTextWidth - optionTextWidth;
        this._rightArrow.drawImage(ctx, rightArrowX, cursorY);
      }
    });
  }

  private _getCurrentSetting(): (typeof this._settingsList)[number] {
    const setting = this._settingsList[this._currentIndex];

    if (!setting) {
      throw new RangeError(`SettingsMenu: no setting exists at index ${this._currentIndex}`);
    }

    return setting;
  }
}
