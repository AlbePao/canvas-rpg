import { Events } from '../../lib/Events';
import type { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { HERO_OPENS_CHEST, HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import { emitHeroItemCollect } from '../Hero/hero.utils';
import { InteractiveObject } from '../InteractiveObject';
import { Sprite } from '../Sprite';
import type { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import type { ChestConfig, ChestStatus } from './chest.types';

export class Chest extends InteractiveObject {
  private readonly _body: Sprite;

  get status(): ChestStatus {
    return this._status;
  }
  private _status: ChestStatus;

  get removeAfterLoot(): boolean {
    return this._removeAfterLoot;
  }
  private readonly _removeAfterLoot: boolean;

  constructor(config: ChestConfig) {
    super(config);

    const { assets, chestStatuses } = GameRegistry;
    const { id, status = 'closed', removeAfterLoot = false } = config;

    this.isSolid = true;
    this._status = status;
    this._removeAfterLoot = removeAfterLoot;

    const { hFrames, vFrames, frameSize, position, resource } = assets.get('chest');

    this._body = new Sprite({
      id: `${id}-chest-sprite`,
      resource,
      hFrames,
      vFrames,
      frameSize,
      position,
      frame: chestStatuses.get(status),
    });
    this.addChild(this._body);
  }

  override ready(): void {
    Events.on<GameObject>(HERO_REQUESTS_ACTION, this, (target) => {
      if (target !== this || this._status === 'open') {
        return;
      }

      const content = this.getContent();

      if (!content) {
        return;
      }

      const { payload, portraitFrame, text } = content;

      if (text.length > 0) {
        this.applyInteractionFlag(payload);
        const { itemKey } = payload;
        if (itemKey) {
          this._openChest();
        }

        const textBox = this.createDialogue({ portraitFrame, text });
        Events.once<TextBox>(
          TEXT_BOX_CLOSE,
          this,
          (closed) => closed === textBox,
          () => {
            this._collectItem(itemKey);
          },
        );
        Events.emit(TEXT_BOX_OPEN, textBox);

        return;
      }

      // No text box to display, collect the item directly
      this._openChest();
      this._collectItem(payload.itemKey);
    });
  }

  private _openChest(): void {
    // Update chest state and sprite frame to open
    this._status = 'open';
    this._body.frame = GameRegistry.chestStatuses.get('open');
  }

  private _collectItem(itemKey?: string): void {
    if (!itemKey) {
      return;
    }

    // Emit item collect event
    emitHeroItemCollect(itemKey);

    // Emit chest opened event
    Events.emit<Chest>(HERO_OPENS_CHEST, this);

    if (this._removeAfterLoot) {
      this.destroy();
    }
  }
}
