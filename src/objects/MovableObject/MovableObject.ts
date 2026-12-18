import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import {
  gridUnitsToPixels,
  neighborCell,
  pixelsToContainingCell,
  pixelsToGridCellExact,
} from '../../lib/Game/game.utils';
import { GameRegistry } from '../../lib/GameRegistry';
import type { ScreenTransition } from '../../lib/ScreenTransition';
import { SCREEN_TRANSITION_END, SCREEN_TRANSITION_START } from '../../lib/ScreenTransition/screenTransition.constants';
import type { Vector2 } from '../../lib/Vector2';
import type { GridUnits2D } from '../../lib/Vector2/vector2.types';
import type { Directions } from '../../types/directions';
import { InteractiveObject } from '../InteractiveObject';
import { Sprite } from '../Sprite';
import type { TextBox } from '../TextBox';
import { TEXT_BOX_CLOSE, TEXT_BOX_OPEN } from '../TextBox/textBox.constants';
import {
  BEHAVIOR_END,
  BEHAVIOR_SCHEDULE_DELAY,
  CUTSCENE_BEHAVIOR_RETRY_DELAY,
  DEFAULT_WALKING_SPEED,
  MOVABLE_OBJECT_LOCK_SOURCES,
  STANDING_FRAMES,
  WALKING_FRAMES,
} from './movableObject.constants';
import type { MovableObjectBehavior, MovableObjectConfig, MovableObjectLockReason } from './movableObject.types';

/**
 * Shared base for any grid-walking GameObject (Hero, Npc): tracks facing direction and a
 * "reserved" destination cell it's walking towards, locks movement/animation while a
 * text box is open, the game is paused, or the level is transitioning, and drives the
 * optional sequenced `behaviorConfig` loop (walk/stand steps used by Npc patrols).
 */
export abstract class MovableObject extends InteractiveObject {
  protected readonly defaultFacingDirection: Directions = 'down';
  facingDirection = this.defaultFacingDirection;
  protected abstract readonly body: Sprite;
  protected walkingSpeed = DEFAULT_WALKING_SPEED;

  // Tracks which lock sources are currently active, so movement only unlocks once ALL of them have cleared
  private readonly _activeLocks = new Set<MovableObjectLockReason | ScreenTransition | TextBox>();

  protected get isLocked(): boolean {
    return this._activeLocks.size > 0;
  }

  protected readonly behaviorConfig: MovableObjectBehavior[];
  protected behaviorIndex = 0;
  private _retryTimeout: number | null = null;

  get destinationPosition(): Vector2 {
    return this._destinationPosition;
  }
  private readonly _destinationPosition: Vector2;

  constructor(config: MovableObjectConfig) {
    super(config);

    const { behaviorConfig = [], facingDirection } = config;

    this.behaviorConfig = behaviorConfig;
    this._destinationPosition = this.position.duplicate();

    if (facingDirection) {
      this.defaultFacingDirection = facingDirection;
    }
  }

  override ready(): void {
    // Lock movement + freeze animation while paused, a text box is open, or the level is transitioning
    for (const [reason, lockEvent, unlockEvent] of MOVABLE_OBJECT_LOCK_SOURCES) {
      Events.on(lockEvent, this, () => {
        this._lockMovement(reason);
      });
      Events.on(unlockEvent, this, () => {
        this._unlockMovement(reason);
      });
    }
    Events.on<TextBox>(TEXT_BOX_OPEN, this, (box) => {
      this._lockMovement(box);
    });
    Events.on<TextBox>(TEXT_BOX_CLOSE, this, (box) => {
      this._unlockMovement(box);
    });
    Events.on<ScreenTransition>(SCREEN_TRANSITION_START, this, (transition) => {
      this._lockMovement(transition);
    });
    Events.on<ScreenTransition>(SCREEN_TRANSITION_END, this, (transition) => {
      this._unlockMovement(transition);
    });

    this.changeFacingDirection(this.defaultFacingDirection);

    this._setBehaviorLoop();
  }

  private _lockMovement(reason: MovableObjectLockReason | ScreenTransition | TextBox): void {
    const wasLocked = this.isLocked;
    this._activeLocks.add(reason);
    if (!wasLocked) {
      this.body.animations?.pause();
    }
  }

  private _unlockMovement(reason: MovableObjectLockReason | ScreenTransition | TextBox): void {
    if (this._activeLocks.delete(reason) && !this.isLocked) {
      this.body.animations?.resume();
    }
  }

  // Centralized method for changing destination.
  // Subclasses MUST use this instead of modifying this.destinationPosition.x manually.
  setNewDestination(newX: number, newY: number): void {
    const level = Game.level;
    if (level && this.parent === level) {
      level.registerPosition(pixelsToContainingCell({ x: newX, y: newY }), this);
    }

    this._destinationPosition.x = newX;
    this._destinationPosition.y = newY;
  }

  protected prepareWalkingStep(direction: Directions): GridUnits2D {
    const cell = neighborCell(pixelsToGridCellExact(this.destinationPosition), direction);
    this.facingDirection = direction;
    this.body.animations?.play(WALKING_FRAMES[direction]);
    return cell;
  }

  protected walkToCell({ x, y }: GridUnits2D): void {
    this.setNewDestination(gridUnitsToPixels(x), gridUnitsToPixels(y));
  }

  protected startBehavior(_behavior: MovableObjectBehavior): void {
    // ...
  }

  private _setBehaviorLoop(): void {
    if (this.behaviorConfig.length === 0) {
      return;
    }

    // If we have a behavior, kick off after a short delay - track this timeout
    this.scheduleTimeout(() => {
      this._doBehaviorEvent();
    }, BEHAVIOR_SCHEDULE_DELAY);

    Events.on<string>(BEHAVIOR_END, this, (id) => {
      if (id !== this.id) {
        return;
      }

      // Setting the next event to fire
      this.behaviorIndex += 1;

      if (this.behaviorIndex === this.behaviorConfig.length) {
        this.behaviorIndex = 0;
      }

      // Do it again!
      this._doBehaviorEvent();
    });
  }

  private _doBehaviorEvent(): void {
    const isCutscenePlaying = this._activeLocks.has('cutscene');

    if (isCutscenePlaying) {
      this._retryTimeout ??= this.scheduleTimeout(() => {
        this._retryTimeout = null;
        this._doBehaviorEvent();
      }, CUTSCENE_BEHAVIOR_RETRY_DELAY);

      return;
    }

    this._retryTimeout = null;
    const behavior = this.behaviorConfig[this.behaviorIndex];

    if (!behavior) {
      throw new RangeError(`MovableObject: no behavior exists at index ${this.behaviorIndex}`);
    }

    this.startBehavior(behavior);
  }

  protected changeFacingDirection(direction: Directions): void {
    this.facingDirection = direction;
    this.body.animations?.play(STANDING_FRAMES[direction]);
  }

  protected createShadowSprite(id: string): Sprite {
    return Sprite.fromAsset(GameRegistry.assets.get('shadow'), { id });
  }
}
