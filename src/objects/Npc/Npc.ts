import { validateAnimationFrames } from '../../lib/Animations/animations.utils';
import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GRID_SIZE } from '../../lib/Game/game.constants';
import { pixelsToGridCellExact } from '../../lib/Game/game.utils';
import type { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { ScreenTransition } from '../../lib/ScreenTransition';
import type { Battle } from '../Battle';
import { BATTLE_START } from '../Battle/battle.constants';
import { HERO_REQUESTS_ACTION } from '../Hero/hero.constants';
import { emitHeroItemCollect } from '../Hero/hero.utils';
import { MovableObject } from '../MovableObject';
import { BEHAVIOR_END, BEHAVIOR_RETRY_DELAY, DEFAULT_WALKING_SPEED } from '../MovableObject/movableObject.constants';
import { moveTowards } from '../MovableObject/movableObject.utils';
import { SelectionBox } from '../SelectionBox';
import { SELECTION_BOX_CLOSE, SELECTION_BOX_OPEN } from '../SelectionBox/selectionBox.constants';
import type { SelectionBoxCloseData } from '../SelectionBox/selectionBox.types';
import { getAvailableSelectionOptions } from '../SelectionBox/selectionBox.utils';
import { Sprite } from '../Sprite';
import type { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_CLOSE_REQUESTED, TEXT_BOX_END, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import type { NpcBehavior, NpcConfig } from './npc.types';

export class Npc extends MovableObject {
  protected readonly body: Sprite;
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

      this.applyInteractionFlag(payload);
      let reward = payload.itemKey;
      const { battle } = payload;
      const textBox = this.createDialogue({ portraitFrame, text, autoClose: !battle });
      const pending = new Set<number>();
      Events.once<TextBox>(
        TEXT_BOX_CLOSE,
        this,
        (closed) => closed === textBox,
        () => {
          for (const id of pending) {
            Events.off(id);
          }
          this.changeFacingDirection(this.behaviorConfig[this.behaviorIndex]?.direction ?? this.defaultFacingDirection);
          if (reward) {
            emitHeroItemCollect(reward);
          }
        },
      );

      if (battle) {
        pending.add(
          Events.once<TextBox>(
            TEXT_BOX_CLOSE_REQUESTED,
            this,
            (requested) => requested === textBox,
            () => {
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

                Events.emit<TextBox>(TEXT_BOX_CLOSE, textBox);
                Events.emit<Battle>(BATTLE_START, battleInstance);
              });
            },
          ),
        );
      } else if (options.length > 0) {
        pending.add(
          Events.once<TextBox>(
            TEXT_BOX_END,
            this,
            (finished) => finished === textBox,
            () => {
              const availableOptions = getAvailableSelectionOptions(options);
              if (availableOptions.length === 0) {
                return;
              }

              const selection = new SelectionBox({ id: `selection-box-for-${this.id}`, options: availableOptions });
              pending.add(
                Events.once<SelectionBoxCloseData>(
                  SELECTION_BOX_CLOSE,
                  this,
                  ({ box }) => box === selection,
                  ({ option }) => {
                    if (!option?.payload) {
                      return;
                    }
                    this.applyInteractionFlag(option.payload);
                    const { response, itemKey } = option.payload;
                    if (response?.length) {
                      reward = itemKey ?? reward;
                      textBox.updateLines({ text: response });
                    } else if (itemKey) {
                      Events.emit(TEXT_BOX_CLOSE, textBox);
                      emitHeroItemCollect(itemKey);
                    }
                  },
                ),
              );
              Events.emit(SELECTION_BOX_OPEN, selection);
            },
          ),
        );
      }

      Events.emit(TEXT_BOX_OPEN, textBox);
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
