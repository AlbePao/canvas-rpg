import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { pixelsToContainingCell } from '../../lib/Game/game.utils';
import { GameRegistry } from '../../lib/GameRegistry';
import type { Vector2 } from '../../lib/Vector2';
import type { Directions } from '../../types/directions';
import { InteractiveObject } from '../InteractiveObject';
import { Sprite } from '../Sprite';
import {
  BEHAVIOR_END,
  BEHAVIOR_SCHEDULE_DELAY,
  CUTSCENE_BEHAVIOR_RETRY_DELAY,
  DEFAULT_WALKING_SPEED,
  MOVABLE_OBJECT_LOCK_SOURCES,
  MOVABLE_OBJECT_UNLOCK_SOURCES,
} from './movableObject.constants';
import type { MovableObjectBehavior, MovableObjectConfig, MovableObjectLockReason } from './movableObject.types';
import { getStandingFrame } from './movableObject.utils';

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
  protected isLocked = false;
  protected walkingSpeed = DEFAULT_WALKING_SPEED;

  // Tracks which lock sources are currently active, so movement only unlocks once ALL of them have cleared
  private readonly _activeLocks = new Set<MovableObjectLockReason>();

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
    for (const [event, reason] of MOVABLE_OBJECT_LOCK_SOURCES) {
      Events.on(event, this, () => {
        this._activeLocks.add(reason);
        this.isLocked = true;
        this.body.animations?.pause();
      });
    }

    // Unlock movement + resume animation only once every lock source has cleared
    for (const [event, reason] of MOVABLE_OBJECT_UNLOCK_SOURCES) {
      Events.on(event, this, () => {
        this._activeLocks.delete(reason);

        if (this._activeLocks.size === 0) {
          this.isLocked = false;
          this.body.animations?.resume();
        }
      });
    }

    if (this.defaultFacingDirection) {
      this.changeFacingDirection(this.defaultFacingDirection);
    }

    this._setBehaviorLoop();

    // Register this object in the level's spatial grid at its initial position
    Game.level?.registerPosition(pixelsToContainingCell(this.destinationPosition), this);
  }

  // Centralized method for changing destination.
  // Subclasses MUST use this instead of modifying this.destinationPosition.x manually.
  setNewDestination(newX: number, newY: number): void {
    const previous = pixelsToContainingCell(this.destinationPosition);
    const next = pixelsToContainingCell({ x: newX, y: newY });
    Game.level?.updateObjectPosition(previous, next, this);

    this._destinationPosition.x = newX;
    this._destinationPosition.y = newY;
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

    if (this.behaviorConfig.length === 0) {
      return;
    }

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
    this.body.animations?.play(getStandingFrame(direction));
  }

  protected createShadowSprite(id: string): Sprite {
    const { hFrames, vFrames, frameSize, position, resource } = GameRegistry.assets.get('shadow');

    return new Sprite({
      id,
      resource,
      frameSize,
      position,
      hFrames,
      vFrames,
    });
  }
}
