import { Animations } from '../Animations';
import { Events } from '../Events';
import { FrameIndexPattern } from '../FrameIndexPattern';
import { gridUnitsToPixels } from '../Game/game.utils';
import { GameRegistry } from '../GameRegistry';
import type { AnimationObjectType } from '../GameRegistry/gameRegistry.types';
import { Vector2 } from '../Vector2';
import type { GameObjectConfig, GameObjectDrawLayer } from './gameObject.types';

export class GameObject {
  readonly id: string;
  position: Vector2;
  private _children: GameObject[] = [];
  private _parent: GameObject | null = null;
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

  // Floor children are kept separate; default children are copied and sorted for each draw.
  private _floorChildren: GameObject[] = [];
  private _defaultChildren: GameObject[] = [];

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
    for (const child of this._floorChildren) {
      child.draw(ctx, drawPosX, drawPosY);
    }

    // Pass on children
    for (const child of this._getDrawChildrenOrdered()) {
      child.draw(ctx, drawPosX, drawPosY);
    }
  }

  private _getDrawChildrenOrdered(): GameObject[] {
    if (this._defaultChildren.length < 2) {
      return this._defaultChildren;
    }

    return [...this._defaultChildren].sort((a, b) => {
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
    this._addToLayerBucket(gameObject);
  }

  removeChild(gameObject: GameObject): void {
    Events.unsubscribe(gameObject);
    this._children = this._children.filter((g) => gameObject !== g);
    this._removeFromLayerBucket(gameObject);

    if (gameObject._parent === this) {
      gameObject._parent = null;
    }
  }

  private _addToLayerBucket(child: GameObject): void {
    if (child.drawLayer === 'floor') {
      this._floorChildren.push(child);
    } else {
      this._defaultChildren.push(child);
    }
  }

  private _removeFromLayerBucket(child: GameObject): void {
    if (child.drawLayer === 'floor') {
      this._floorChildren = this._floorChildren.filter((g) => g !== child);
    } else {
      this._defaultChildren = this._defaultChildren.filter((g) => g !== child);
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

  protected createAnimations(objectType: AnimationObjectType, key?: string): Animations | null {
    const animationConfig = GameRegistry.getAnimationConfig(objectType, key);
    let animations: Animations | null = null;

    if (animationConfig && Object.keys(animationConfig).length > 0) {
      const patterns = new Map<string, FrameIndexPattern>();

      // Keys are already validated by the animations schema (character frames or tile names)
      for (const [key, value] of Object.entries(animationConfig)) {
        patterns.set(key, new FrameIndexPattern(value));
      }

      animations = new Animations(patterns);
    }

    return animations;
  }
}
