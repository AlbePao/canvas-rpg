import { Events } from '../../lib/Events';
import type { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { StoryFlags } from '../../lib/StoryFlags';
import { HERO_OPENS_CHEST, HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import { emitHeroItemCollect } from '../Hero/hero.utils';
import { InteractiveObject } from '../InteractiveObject';
import { Sprite } from '../Sprite';
import { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import type { ChestConfig, ChestStatus } from './chest.types';

export class Chest extends InteractiveObject {
  private readonly _body: Sprite;

  get status(): ChestStatus {
    return this._status;
  }
  private _status: ChestStatus = 'closed';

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
    Events.on<GameObject>(HERO_REQUESTS_ACTION, this, ({ position }) => {
      const { x, y } = position;

      if (!this.position.matches([x, y]) || this._status === 'open') {
        return;
      }

      const content = this.getContent();

      if (!content) {
        return;
      }

      const { payload, portraitFrame, text } = content;

      if (text.length > 0) {
        let contentItemKey: string;

        // Potentially add a story flag
        if (payload.addsFlag) {
          StoryFlags.add(payload.addsFlag);
        }

        // Save the item to collect when text box is closed and hero satisfies the story flags
        if (payload.itemKey) {
          contentItemKey = payload.itemKey;
          this._openChest();
        }

        // Emit the textbox
        Events.emit<TextBox>(
          TEXT_BOX_OPEN,
          new TextBox({
            id: `text-box-for-${this.id}`,
            portraitFrame,
            text,
          }),
        );

        const endingSub = Events.on(TEXT_BOX_CLOSE, this, () => {
          // Collect the item after text box close
          this._collectItem(contentItemKey);
          Events.off(endingSub);
        });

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
