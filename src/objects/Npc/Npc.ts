import { validateAnimationFrames } from '../../lib/Animations/animations.utils';
import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { pixelsToGridCellExact } from '../../lib/Game/game.utils';
import type { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { StoryFlags } from '../../lib/StoryFlags';
import type { Battle } from '../Battle';
import { BATTLE_START } from '../Battle/battle.constants';
import { HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import { emitHeroItemCollect } from '../Hero/hero.utils';
import { MovableObject } from '../MovableObject';
import { BEHAVIOR_END, BEHAVIOR_RETRY_DELAY, DEFAULT_WALKING_SPEED } from '../MovableObject/movableObject.constants';
import { moveTowards } from '../MovableObject/movableObject.utils';
import { SelectionBox } from '../SelectionBox';
import { SELECTION_BOX_CLOSE, SELECTION_BOX_OPEN } from '../SelectionBox/selectionBox.constants';
import type { SelectionOption } from '../SelectionBox/selectionBox.types';
import { getAvailableSelectionOptions } from '../SelectionBox/selectionBox.utils';
import { Sprite } from '../Sprite';
import { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_CLOSE_REQUESTED, TEXT_BOX_END, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import type { NpcBehavior, NpcConfig } from './npc.types';

export class Npc extends MovableObject {
  protected readonly body: Sprite;
  private _contentItemKey: string | null = null;
  /**
   * Tracks whether THIS Npc is the one currently awaiting its own text box to
   * close, since TEXT_BOX_CLOSE is a global event fired for any text box in the game.
   */
  private _isAwaitingTextBoxClose = false;
  private _isWalking = false;

  constructor(config: NpcConfig) {
    super(config);

    const { id, npc } = config;

    // Opt into being solid
    this.isSolid = true;

    const asset = GameRegistry.assets.get(npc);
    const animationConfig = GameRegistry.getAnimationConfig('npc');
    if (animationConfig) {
      validateAnimationFrames(npc, asset, animationConfig);
    }
    const { hFrames, vFrames, frameSize, position, resource } = asset;

    // Shadow under feet is separated from body to stay in place when npc is doing some actions, like walking or jumping
    this.addChild(this.createShadowSprite(`${id}-npc-shadow-sprite`));

    // Body sprite
    this.body = new Sprite({
      id: `${id}-npc-body-sprite`,
      resource,
      frameSize,
      hFrames,
      vFrames,
      position,
      animations: this.createAnimations('npc'),
    });
    this.addChild(this.body);
  }

  override ready(): void {
    super.ready();

    Events.on<GameObject>(HERO_REQUESTS_ACTION, this, (target) => {
      if (target !== this) {
        return;
      }

      const content = this.getContent();

      if (!content) {
        return;
      }

      const heroDirection = Game.level?.hero?.facingDirection;

      if (heroDirection === 'down') {
        this.changeFacingDirection('up');
      } else if (heroDirection === 'up') {
        this.changeFacingDirection('down');
      } else if (heroDirection === 'right') {
        this.changeFacingDirection('left');
      } else if (heroDirection === 'left') {
        this.changeFacingDirection('right');
      }

      const { payload, portraitFrame, text, options } = content;

      // Potentially add a story flag
      if (payload.addsFlag) {
        StoryFlags.add(payload.addsFlag);
      }

      // Save locally the item to collect when text box is closed and hero satisfies the story flags
      if (payload.itemKey) {
        this._contentItemKey = payload.itemKey;
      }

      // Instantiate and emit the textbox
      const textBox = new TextBox({
        id: `text-box-for-${this.id}`,
        portraitFrame,
        text,
        autoClose: !payload.battle, // If there is a battle, disable auto-close
      });

      Events.emit<TextBox>(TEXT_BOX_OPEN, textBox);
      this._isAwaitingTextBoxClose = true;

      // Start battle
      if (payload.battle) {
        const battle = payload.battle;
        const confirmSub = Events.on<TextBox>(TEXT_BOX_CLOSE_REQUESTED, this, (currentTextBox) => {
          if (currentTextBox !== textBox) {
            return;
          }

          // Lock text box to prevent further interaction until the battle is started
          textBox.lock();

          new ScreenTransition(async () => {
            let battleInstance: Battle;

            try {
              const { Battle } = await import('../Battle');
              battleInstance = new Battle(battle, this);
            } catch (error) {
              textBox.unlock();
              throw error;
            }

            // Transition is done, now we can close the text box and start the battle
            Events.emit<TextBox>(TEXT_BOX_CLOSE, textBox);
            Events.emit<Battle>(BATTLE_START, battleInstance);
          });

          Events.off(confirmSub);
        });

        return;
      }

      // After all text is displayed, open possibly selection box if options are available
      const availableOptions = getAvailableSelectionOptions(options);

      if (availableOptions.length > 0) {
        const textBoxEndSub = Events.on(TEXT_BOX_END, this, () => {
          Events.emit<SelectionBox>(
            SELECTION_BOX_OPEN,
            new SelectionBox({
              id: `selection-box-for-${this.id}`,
              options: availableOptions,
            }),
          );

          Events.off(textBoxEndSub);
        });

        const selectionBoxClosedSub = Events.on<SelectionOption>(SELECTION_BOX_CLOSE, this, (selectedOption) => {
          const payload = selectedOption.payload;
          if (!payload) {
            Events.off(selectionBoxClosedSub);
            return;
          }

          const { response, addsFlag, itemKey } = payload;

          // Potentially add a story flag
          if (addsFlag) {
            StoryFlags.add(addsFlag);
          }

          if (response && response.length > 0) {
            // Save locally the item to collect when text box is closed
            if (itemKey) {
              this._contentItemKey = itemKey;
            }

            // Update textbox instance with selected option response
            textBox.updateLines({
              id: `text-box-for-${this.id}`,
              portraitFrame,
              text: response,
            });
          } else if (itemKey) {
            // No response, give item directly to the hero after closing the textbox
            Events.emit(TEXT_BOX_CLOSE);
            emitHeroItemCollect(itemKey);
          }

          Events.off(selectionBoxClosedSub);
        });
      }
    });

    Events.on(TEXT_BOX_CLOSE, this, () => {
      /**
       * TEXT_BOX_CLOSE fires for ANY text box closing (another Npc, aChest, the save confirmation, etc.),
       * so only react when this Npc actually has one open/pending.
       */
      if (!this._isAwaitingTextBoxClose) {
        return;
      }
      this._isAwaitingTextBoxClose = false;

      const resetDirection = this.behaviorConfig[this.behaviorIndex]?.direction ?? this.defaultFacingDirection;
      this.changeFacingDirection(resetDirection);

      if (this._contentItemKey) {
        // Now hero can collect the item
        emitHeroItemCollect(this._contentItemKey);
        // Reset the items once hero collects it
        this._contentItemKey = null;
      }
    });
  }

  override step(): void {
    if (!this._isWalking || this.isLocked) {
      return;
    }

    // Move towards the walk target
    const distance = moveTowards(this, this.destinationPosition, this.walkingSpeed);
    const hasArrived = distance === 0;

    if (hasArrived) {
      this._isWalking = false;
      this.walkingSpeed = DEFAULT_WALKING_SPEED;
      this.position.x = this.destinationPosition.x;
      this.position.y = this.destinationPosition.y;
      Events.emit<string>(BEHAVIOR_END, this.id);
    }
  }

  protected override startBehavior(behavior: NpcBehavior): void {
    const { type } = behavior;

    if (type === 'stand') {
      const { direction, duration } = behavior;

      if (!this.isLocked) {
        this.changeFacingDirection(direction);
      }

      if (duration) {
        this.scheduleTimeout(() => {
          Events.emit<string>(BEHAVIOR_END, this.id);
        }, duration);
      }
    } else if (type === 'walk') {
      if (this.isLocked) {
        this.scheduleTimeout(() => {
          this.startBehavior(behavior);
        }, BEHAVIOR_RETRY_DELAY);

        return;
      }

      const { direction, speed } = behavior;

      // Calculate the walk target based on direction and distance
      let nextX = this.destinationPosition.x;
      let nextY = this.destinationPosition.y;

      if (direction === 'down') {
        nextY += GRID_SIZE;
        this.body.animations?.play('walkDown');
      } else if (direction === 'up') {
        nextY -= GRID_SIZE;
        this.body.animations?.play('walkUp');
      } else if (direction === 'left') {
        nextX -= GRID_SIZE;
        this.body.animations?.play('walkLeft');
      } else if (direction === 'right') {
        nextX += GRID_SIZE;
        this.body.animations?.play('walkRight');
      }

      this.walkingSpeed = (speed ?? 1) * DEFAULT_WALKING_SPEED;
      this.facingDirection = direction;

      // Validate the walk target is free of walls and solid objects
      const cell = pixelsToGridCellExact({ x: nextX, y: nextY });
      const isBlocked = !(Game.level?.isWalkable(cell) ?? false);

      if (isBlocked) {
        this.changeFacingDirection(direction);
        this.scheduleTimeout(() => {
          this.startBehavior(behavior);
        }, BEHAVIOR_RETRY_DELAY);
        return;
      }

      this._isWalking = true;
      this.setNewDestination(nextX, nextY); // O(1) automatic grid update
    }
  }
}
