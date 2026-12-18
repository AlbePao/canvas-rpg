import type { ReadonlyRecord } from '../../types/readonlyRecord';
import { Animations } from '../Animations';
import { Events } from '../Events';
import { FrameIndexPattern } from '../FrameIndexPattern';
import type { AnimationConfig } from '../FrameIndexPattern/frameIndexPattern.types';
import { gridUnitsToPixels } from '../Game/game.utils';
import { Vector2 } from '../Vector2';
import type { GameObjectConfig, GameObjectDrawLayer } from './gameObject.types';

export class GameObject {
  readonly id: string;
  position: Vector2;
  private _children: GameObject[] = [];
  private _parent: GameObject | null = null;
  protected get parent(): GameObject | null {
    return this._parent;
  }
  isSolid = false;

  get drawLayer(): GameObjectDrawLayer | null {
    return this._drawLayer;
  }
  set drawLayer(drawLayer: GameObjectDrawLayer | null) {
    if (this._drawLayer === drawLayer) {
      return;
    }

    if (this._parent) {
      throw new DOMException('GameObject: drawLayer cannot be changed after adding to a parent.', 'InvalidStateError');
    }

    this._drawLayer = drawLayer;
  }
  private _drawLayer: GameObjectDrawLayer | null = null;

  private _hasReadyBeenCalled = false;
  private readonly _pendingTimeouts = new Set<number>();

  private _firstDrawPass: GameObject[] = [];
  private _secondDrawPass: GameObject[] = [];

  protected get firstDrawPass(): readonly GameObject[] {
    return this._firstDrawPass;
  }

  protected get secondDrawPass(): readonly GameObject[] {
    return this._secondDrawPass;
  }

  protected isFirstDrawPass(child: GameObject): boolean {
    return child.drawLayer === 'floor';
  }

  constructor(config: GameObjectConfig) {
    const { id, x = 0, y = 0 } = config;

    this.id = id;
    this.position = new Vector2(gridUnitsToPixels(x), gridUnitsToPixels(y));
  }

  stepEntry(delta: number): void {
    // Call updates on all children first
    this._children.forEach((child) => {
      child.stepEntry(delta);
    });

    // Call read on the first frame
    if (!this._hasReadyBeenCalled) {
      this._hasReadyBeenCalled = true;
      this.ready();
    }

    // Call any implemented step code
    this.step(delta);
  }

  // Called before the first 'step'
  ready(): void {
    //
  }

  // Called once every frame
  step(_delta: number): void {
    // ...
  }

  // Draw entry
  draw(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const drawPosX = Math.floor(x + this.position.x);
    const drawPosY = Math.floor(y + this.position.y);

    // Do the actual rendering for Images
    this.drawImage(ctx, drawPosX, drawPosY);

    // floor children first (insertion order — static tiles)
    for (const child of this._firstDrawPass) {
      child.draw(ctx, drawPosX, drawPosY);
    }

    // Pass on children
    for (const child of this._getDrawChildrenOrdered()) {
      child.draw(ctx, drawPosX, drawPosY);
    }
  }

  private _getDrawChildrenOrdered(): readonly GameObject[] {
    if (this._secondDrawPass.length < 2) {
      return this._secondDrawPass;
    }

    return [...this._secondDrawPass].sort((a, b) => {
      // worldTop layer renders last (above Y-sorted objects)
      if (a.drawLayer === 'worldTop' && b.drawLayer !== 'worldTop') {
        return 1;
      } else if (b.drawLayer === 'worldTop' && a.drawLayer !== 'worldTop') {
        return -1;
      }

      // Default: sort by Y position (top of sprite)
      return a.position.y > b.position.y ? 1 : -1;
    });
  }

  drawImage(_ctx: CanvasRenderingContext2D, _drawPosX: number, _drawPosY: number): void {
    // ...
  }

  // Remove from the tree
  destroy(): void {
    // Clear all pending timeouts
    for (const timeoutId of this._pendingTimeouts) {
      clearTimeout(timeoutId);
    }
    this._pendingTimeouts.clear();

    Events.unsubscribe(this);

    for (const child of [...this._children]) {
      child.destroy();
    }
    this._parent?.removeChild(this);
  }

  // Other Game Objects are nestable inside this one
  addChild(gameObject: GameObject): void {
    gameObject._parent = this;
    this._children.push(gameObject);
    const bucket = this.isFirstDrawPass(gameObject) ? this._firstDrawPass : this._secondDrawPass;
    bucket.push(gameObject);
  }

  protected removeChild(gameObject: GameObject): void {
    this._children = this._children.filter((g) => gameObject !== g);
    if (this.isFirstDrawPass(gameObject)) {
      this._firstDrawPass = this._firstDrawPass.filter((child) => child !== gameObject);
    } else {
      this._secondDrawPass = this._secondDrawPass.filter((child) => child !== gameObject);
    }

    if (gameObject._parent === this) {
      gameObject._parent = null;
    }
  }

  protected scheduleTimeout(callback: () => void, delay: number): number {
    const timeoutId = window.setTimeout(() => {
      this._pendingTimeouts.delete(timeoutId);
      callback();
    }, delay);
    this._pendingTimeouts.add(timeoutId);
    return timeoutId;
  }

  protected createAnimations(config: ReadonlyRecord<string, AnimationConfig> | null): Animations | null {
    if (!config) {
      return null;
    }

    const patterns = new Map(Object.entries(config).map(([key, value]) => [key, new FrameIndexPattern(value)]));
    return patterns.size ? new Animations(patterns) : null;
  }
}
