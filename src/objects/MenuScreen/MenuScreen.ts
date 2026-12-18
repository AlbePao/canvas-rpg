import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { userPressDirectionKeys, userPressEnterKeys, userPressExitKeys } from '../../lib/Input/input.utils';
import { ScreenTransition } from '../../lib/ScreenTransition';
import type { ScreenTransitionConfig } from '../../lib/ScreenTransition/screenTransition.types';
import { createSpriteTextLine, drawTextLine } from '../../lib/Text';
import type { BaseOption } from '../../types/baseOption';
import { ArrowIndicator } from '../ArrowIndicator';
import { BoxBackdrop } from '../BoxBackdrop';
import {
  SELECTION_INDICATOR_OFFSET,
  SELECTION_INDICATOR_X_OFFSET,
  SELECTION_INDICATOR_Y_OFFSET,
  SELECTION_OPTION_HEIGHT,
} from '../SelectionBox/selectionBox.constants';
import { getCircularIndex } from '../SelectionBox/selectionBox.utils';
import { MENU_SCREEN_CLOSE, MENU_SCREEN_GO_BACK_KEY, MENU_SCREEN_VISIBLE_ITEMS } from './menuScreen.constants';
import type { MenuScreenConfig, MenuScreenRow } from './menuScreen.types';

export abstract class MenuScreen<T extends BaseOption = BaseOption> extends GameObject {
  private _rows: MenuScreenRow<T>[] = [];
  protected currentIndex = 0;
  // Handles the index of the first visible element in the viewport
  protected scrollOffset = 0;

  protected readonly visibleItems: number;
  protected isIndicatorLocked = false;

  private readonly _closeTransitionConfig?: ScreenTransitionConfig;
  protected readonly backdrop = new BoxBackdrop({
    id: `${this.id}-inventory-screen-backdrop`,
    width: Game.containerSizes.canvasWidth,
    height: Game.containerSizes.canvasHeight,
  });
  protected readonly indicator = new ArrowIndicator({
    id: `${this.id}-arrow-indicator`,
    direction: 'right',
  });

  constructor(config: MenuScreenConfig) {
    const { id, closeTransition, visibleItems = MENU_SCREEN_VISIBLE_ITEMS } = config;

    super({
      id: `${id}-menu-screen`,
    });

    this.drawLayer = 'hud';
    this.visibleItems = visibleItems;

    if (closeTransition) {
      this._closeTransitionConfig = { transition: closeTransition };
    }
  }

  override step(_delta: number): void {
    if (this.isIndicatorLocked) {
      return;
    }

    // Close screen if player presses Q key while it's open
    if (userPressExitKeys()) {
      this.close();
      return;
    }

    if (userPressEnterKeys()) {
      // Open selected item handler
      const item = this.getSelectedItem();
      if (item.key === MENU_SCREEN_GO_BACK_KEY) {
        this.close();
      } else {
        this.onItemSelect(item);
      }
    } else if (userPressDirectionKeys('up')) {
      // Move arrow up
      this.currentIndex = getCircularIndex(this.currentIndex, -1, this._rows.length);
      this.updateScrollOffset();
    } else if (userPressDirectionKeys('down')) {
      // Move arrow down
      this.currentIndex = getCircularIndex(this.currentIndex, 1, this._rows.length);
      this.updateScrollOffset();
    }
  }

  // Update scroll shift
  protected updateScrollOffset(): void {
    const maxScrollOffset = Math.max(0, this._rows.length - this.visibleItems);
    const relativeIndex = this.currentIndex - this.scrollOffset;

    /**
     * If the relative index reaches or exceeds the last visible slot (VISIBLE_ITEMS - 1), force
     * the scrollOffset to move to put the cursor back on the second-to-last slot (VISIBLE_ITEMS - 2)
     */
    if (relativeIndex >= this.visibleItems - 1) {
      this.scrollOffset = this.currentIndex - this.visibleItems + 2;
    }

    /**
     * To ensure the same visual cleanliness when going up, go down with the
     * offset if touch the first slot (relativeIndex 0), keeping the cursor on the second slot (relativeIndex 1)
     */
    if (relativeIndex <= 0 && this.currentIndex > 0) {
      this.scrollOffset = this.currentIndex - 1;
    }

    // Head-to-tail jump
    if (this.currentIndex < this.scrollOffset) {
      this.scrollOffset = this.currentIndex;
    }

    // Apply physical limits: the offset cannot be negative nor exceed the maximum possible
    this.scrollOffset = Math.max(0, Math.min(this.scrollOffset, maxScrollOffset));
  }

  protected onItemSelect(_item: T): void {
    // To be implemented by subclasses
  }

  protected getSelectedItem(): T {
    const row = this._rows[this.currentIndex];

    if (!row) {
      throw new RangeError(`MenuScreen: no item exists at index ${this.currentIndex}`);
    }
    return row.item;
  }

  protected setItems(items: T[]): void {
    if (items.length === 0) {
      throw new RangeError('MenuScreen: no items to display');
    }
    this._rows = items.map((item) => ({ item, line: createSpriteTextLine(item.text, this.id) }));
    this.currentIndex = Math.min(this.currentIndex, items.length - 1);
    this.updateScrollOffset();
  }

  override drawImage(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    this.backdrop.drawImage(ctx, x, y);
    this.indicator.drawImage(
      ctx,
      x + SELECTION_INDICATOR_OFFSET,
      y + SELECTION_INDICATOR_Y_OFFSET + SELECTION_OPTION_HEIGHT * (this.currentIndex - this.scrollOffset),
    );

    this._rows.slice(this.scrollOffset, this.scrollOffset + this.visibleItems).forEach((row, index) => {
      this.drawRow(
        ctx,
        row,
        x + SELECTION_INDICATOR_X_OFFSET,
        y + SELECTION_INDICATOR_Y_OFFSET + index * SELECTION_OPTION_HEIGHT,
      );
    });
  }

  protected drawRow(ctx: CanvasRenderingContext2D, { line }: MenuScreenRow<T>, x: number, y: number): void {
    drawTextLine(ctx, line.words, x, y);
  }

  protected lockIndicator(): void {
    this.isIndicatorLocked = true;
  }

  protected unlockIndicator(): void {
    this.isIndicatorLocked = false;
  }

  protected close(): void {
    new ScreenTransition(() => {
      Events.emit<MenuScreen>(MENU_SCREEN_CLOSE, this);
    }, this._closeTransitionConfig);
  }
}
