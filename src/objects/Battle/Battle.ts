import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameObject } from '../../lib/GameObject';
import { GameRegistry } from '../../lib/GameRegistry';
import { userPressExitKeys } from '../../lib/Input/input.utils';
import { ScreenTransition } from '../../lib/ScreenTransition';
import { StoryFlags } from '../../lib/StoryFlags';
import { TeamMembers } from '../../lib/TeamMembers';
import { Vector2 } from '../../lib/Vector2';
import type { PixelUnits2D } from '../../lib/Vector2/vector2.types';
import { ArrowIndicator } from '../ArrowIndicator';
import { Combatant } from '../Combatant';
import type { InteractiveObject } from '../InteractiveObject';
import { LevelTile } from '../LevelTile';
import { SelectionBox } from '../SelectionBox';
import { SELECTION_BOX_CLOSE, SELECTION_BOX_OPEN } from '../SelectionBox/selectionBox.constants';
import type { SelectionBoxCloseData } from '../SelectionBox/selectionBox.types';
import { Sprite } from '../Sprite';
import { BATTLE_END } from './battle.constants';
import type { BattleActionsValue, BattleConfig, BattleRewardsData } from './battle.types';
import { checkCombatantsDuplicateIds, createStartingPosition } from './battle.utils';

export class Battle extends GameObject {
  private _actionSelection?: SelectionBox<BattleActionsValue>;
  protected readonly indicator = new ArrowIndicator({
    id: `${this.id}-team-arrow-indicator`,
    direction: 'right',
  });

  readonly background: Sprite;
  readonly addsFlag?: string;
  readonly rewardsData: BattleRewardsData;
  readonly opponentTeam: Combatant[];
  readonly team: Combatant[];

  constructor(
    config: BattleConfig,
    readonly starter?: InteractiveObject,
  ) {
    super({
      id: 'battle',
    });

    const { background, team, addsFlag, rewardsData } = config;
    const { canvasWidth, canvasHeight } = Game.containerSizes;
    const { hFrames, vFrames, frameSize, position, resource } = GameRegistry.assets.get(background);

    this.drawLayer = 'hud';

    this.addsFlag = addsFlag;
    this.rewardsData = rewardsData;

    this.opponentTeam = team.map((memberConfig) => new Combatant(memberConfig, 'opponent'));
    this.team = TeamMembers.getAll().map((memberConfig) => new Combatant(memberConfig, 'player'));

    const hasDuplicatedIds = checkCombatantsDuplicateIds([...this.opponentTeam, ...this.team]);

    if (hasDuplicatedIds) {
      throw new Error('Battle: two or more combatants have the same id');
    }

    this.background = new Sprite({
      id: 'battle-background',
      resource,
      frameSize: frameSize ?? new Vector2(canvasWidth, canvasHeight),
      hFrames,
      vFrames,
      position,
    });

    this._generateBattlefield();
  }

  override ready(): void {
    if (this.starter) {
      console.log('Battle started by:', this.starter.id);
    }

    // TODO: open when battle is initiated and at least one combatant is at starting position
    this._openSelectionBox();
  }

  override step(): void {
    if (userPressExitKeys()) {
      this._endBattle();
    }
  }

  override destroy(): void {
    this._actionSelection?.close();
    super.destroy();
  }

  override drawImage(ctx: CanvasRenderingContext2D, drawPosX: number, drawPosY: number): void {
    this.background.draw(ctx, drawPosX, drawPosY);

    this.indicator.drawImage(ctx, drawPosX, drawPosY);
  }

  private _generateBattlefield(): void {
    const { canvasWidth } = Game.containerSizes;

    const startingPositions: PixelUnits2D[] = [
      // Player team starting positions
      { x: 16, y: 32 },
      { x: 16, y: 72 },
      { x: 16, y: 112 },
      // Opponent team starting positions
      { x: canvasWidth - 32, y: 32 },
      { x: canvasWidth - 32, y: 72 },
      { x: canvasWidth - 32, y: 112 },
    ];

    for (const { x, y } of startingPositions) {
      this.addChild(createStartingPosition(`${this.id}-starting-position-${x}-${y}`, { x, y }));
    }

    for (const y of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const tile = new LevelTile({ id: `${this.id}-battle-tile`, tileName: 'ice', y });
      tile.position.x = canvasWidth / 2;
      this.addChild(tile);
    }
  }

  private _openSelectionBox(): void {
    const selection = new SelectionBox<BattleActionsValue>({
      id: `selection-box-for-${this.id}`,
      x: 0,
      y: 0,
      options: [
        { key: 'attack', text: 'Attack' },
        { key: 'useItem', text: 'Use Item' },
        { key: 'flee', text: 'Flee' },
      ],
    });
    this._actionSelection = selection;
    Events.once<SelectionBoxCloseData<BattleActionsValue>>(
      SELECTION_BOX_CLOSE,
      this,
      ({ box }) => box === selection,
      ({ option }) => {
        this._actionSelection = undefined;
        if (option?.key === 'attack') {
          console.log('attack...');
        } else if (option?.key === 'useItem') {
          console.log('use item...');
        } else if (option?.key === 'flee') {
          Events.emit(BATTLE_END);
        }
      },
    );
    Events.emit(SELECTION_BOX_OPEN, selection);
  }

  private _endBattle(): void {
    if (this.addsFlag) {
      // Add the story flag to indicate that the battle has been completed
      StoryFlags.add(this.addsFlag);
    }

    new ScreenTransition(() => {
      Events.emit(BATTLE_END);
    });
  }
}
