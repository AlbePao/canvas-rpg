import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { userPressDirectionKeys, userPressEnterKeys } from '../../lib/Input/input.utils';
import { type Line, createSpriteTextLines, drawTextLine } from '../../lib/Text';
import { ArrowIndicator } from '../ArrowIndicator';
import { BoxBackdrop } from '../BoxBackdrop';
import { TEXT_BOX_BACKDROP_HEIGHT } from '../TextBox/textBox.constants';
import {
  SELECTION_BOX_CLOSE,
  SELECTION_BOX_MAX_VISIBLE_OPTIONS,
  SELECTION_INDICATOR_OFFSET,
  SELECTION_INDICATOR_X_OFFSET,
  SELECTION_INDICATOR_Y_OFFSET,
  SELECTION_OPTION_HEIGHT,
} from './selectionBox.constants';
import type { SelectionBoxCloseData, SelectionBoxConfig, SelectionOption } from './selectionBox.types';
import { getCircularIndex, getScrollOffset } from './selectionBox.utils';

export class SelectionBox<K extends string = string> extends GameObject {
  protected readonly options: SelectionOption<K>[];
  protected currentOptionIndex = 0;
  protected readonly boxWidth: number;
  protected readonly boxHeight: number;
  private readonly _optionsLines: Line[];
  private readonly _visibleOptionsCount: number;
  // Handles the index of the first visible element in the viewport
  private _scrollOffset = 0;

  private readonly _backdrop = new BoxBackdrop({
    id: `${this.id}-selection-box-backdrop`,
    width: 0,
    height: 0,
  });
  private readonly _indicator = new ArrowIndicator({
    id: `${this.id}-arrow-indicator`,
    direction: 'right',
  });

  private _isIndicatorLocked = false;

  constructor(config: SelectionBoxConfig<SelectionOption<K>>) {
    const { id, x, y, options } = config;

    super({
      id,
      x,
      y,
    });

    const { containerSizes } = Game;

    // Draw on top layer
    this.drawLayer = 'hud';

    this.options = options;

    if (this.options.length === 0) {
      throw new RangeError('SelectionBox: no options are available');
    }

    this._optionsLines = createSpriteTextLines(
      this.options.map(({ text }) => text),
      this.id,
    );

    // Calculate selection box width and add padding for the indicator and some spacing
    const width =
      Math.max(...this._optionsLines.map((line) => line.width)) +
      SELECTION_INDICATOR_OFFSET +
      SELECTION_INDICATOR_X_OFFSET;

    this._visibleOptionsCount = Math.min(this.options.length, SELECTION_BOX_MAX_VISIBLE_OPTIONS);

    const height = (this._visibleOptionsCount + 1) * SELECTION_OPTION_HEIGHT;
    this.boxWidth = width;
    this.boxHeight = height;

    // Set backdrop size according to its options' size
    this._backdrop.updateSize(width, height);

    /**
     * If position x and y are set from config, use that params, otherwise
     * set the position according to options size in relation to canvas width and text box height
     */
    const { canvasWidth, canvasHeight } = containerSizes;
    if (x === undefined) {
      this.position.x = canvasWidth - width - 32;
    }
    if (y === undefined) {
      this.position.y = canvasHeight - height - TEXT_BOX_BACKDROP_HEIGHT - 4;
    }
  }

  override step(_delta: number): void {
    if (this._isIndicatorLocked) {
      return;
    }

    if (userPressEnterKeys()) {
      // Emit selected option
      this.onOptionSelect();
    } else if (userPressDirectionKeys('up')) {
      // Move arrow up
      this.currentOptionIndex = getCircularIndex(this.currentOptionIndex, -1, this.options.length);
      this._updateScrollOffset();
    } else if (userPressDirectionKeys('down')) {
      // Move arrow down
      this.currentOptionIndex = getCircularIndex(this.currentOptionIndex, 1, this.options.length);
      this._updateScrollOffset();
    }
  }

  // Keep the selected option inside the visible window
  private _updateScrollOffset(): void {
    this._scrollOffset = getScrollOffset(this.currentOptionIndex, this._scrollOffset, this._visibleOptionsCount);
  }

  override drawImage(ctx: CanvasRenderingContext2D, drawPosX: number, drawPosY: number): void {
    // Draw the backdrop
    this._backdrop.drawImage(ctx, drawPosX, drawPosY);

    // Draw the indicator
    this._indicator.drawImage(
      ctx,
      drawPosX + SELECTION_INDICATOR_OFFSET,
      drawPosY +
        SELECTION_INDICATOR_Y_OFFSET +
        SELECTION_OPTION_HEIGHT * (this.currentOptionIndex - this._scrollOffset),
    );

    // Draw only the options inside the visible window
    const visibleLines = this._optionsLines.slice(this._scrollOffset, this._scrollOffset + this._visibleOptionsCount);

    visibleLines.forEach(({ words }, index) => {
      const cursorX = drawPosX + SELECTION_INDICATOR_X_OFFSET;
      const cursorY = drawPosY + SELECTION_OPTION_HEIGHT * index + SELECTION_INDICATOR_Y_OFFSET;

      drawTextLine(ctx, words, cursorX, cursorY);
    });
  }

  protected onOptionSelect(): void {
    this.close(this.getSelectedOption());
  }

  close(option?: SelectionOption<K>): void {
    Events.emit<SelectionBoxCloseData<K>>(SELECTION_BOX_CLOSE, { box: this, option });
  }

  protected getSelectedOption(): SelectionOption<K> {
    const option = this.options[this.currentOptionIndex];

    if (!option) {
      throw new RangeError(`SelectionBox: no option exists at index ${this.currentOptionIndex}`);
    }

    return option;
  }

  protected lockIndicator(): void {
    this._isIndicatorLocked = true;
  }

  protected unlockIndicator(): void {
    this._isIndicatorLocked = false;
  }
}
