import { Events } from '../../lib/Events';
import { Inventory } from '../../lib/Inventory';
import { MenuScreen } from '../MenuScreen';
import { MENU_SCREEN_GO_BACK_OPTION } from '../MenuScreen/menuScreen.constants';
import { SelectionBox } from '../SelectionBox';
import {
  SELECTION_BOX_CLOSE,
  SELECTION_BOX_OPEN,
  SELECTION_OPTION_HEIGHT,
} from '../SelectionBox/selectionBox.constants';
import type { SelectionBoxCloseData } from '../SelectionBox/selectionBox.types';
import type { InventoryItem, InventoryItemActionsValue } from './inventoryScreen.types';

export class InventoryScreen extends MenuScreen<InventoryItem> {
  constructor() {
    super({
      id: 'inventory',
      closeTransition: 'fadeBlack',
    });

    // Generate and sync items list and lines with the current inventory state
    this._generateItemsList();
  }

  private _generateItemsList(): void {
    this.setItems([
      ...Inventory.getAll().map(({ itemKey, name, quantity }) => ({
        key: itemKey,
        text: name,
        quantity,
      })),
      { ...MENU_SCREEN_GO_BACK_OPTION, quantity: 0 },
    ]);
  }

  protected override onItemSelect(item: InventoryItem): void {
    const itemHandlingBox = new SelectionBox<InventoryItemActionsValue>({
      id: `selection-box-for-${this.id}`,
      x: 0,
      y: 0,
      options: [
        { key: 'useItem', text: 'Use' },
        { key: 'throwItem', text: 'Throw' },
        { key: 'cancel', text: 'Cancel' },
      ],
    });

    itemHandlingBox.position.x = this.position.x + SELECTION_OPTION_HEIGHT;
    itemHandlingBox.position.y = this.position.y + SELECTION_OPTION_HEIGHT * (this.currentIndex - this.scrollOffset);
    this.lockIndicator();
    Events.once<SelectionBoxCloseData<InventoryItemActionsValue>>(
      SELECTION_BOX_CLOSE,
      this,
      ({ box }) => box === itemHandlingBox,
      ({ option }) => {
        if (option?.key === 'useItem') {
          console.log('use item...');
        } else if (option?.key === 'throwItem') {
          Inventory.remove(item.key);
          this._generateItemsList();
        }
        this.unlockIndicator();
      },
    );
    Events.emit<SelectionBox>(SELECTION_BOX_OPEN, itemHandlingBox);
  }
}
