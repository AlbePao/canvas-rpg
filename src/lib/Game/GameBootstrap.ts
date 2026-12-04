import { Main } from '../../objects/Main';
import { GameLoop } from '../GameLoop';
import { GameRegistry } from '../GameRegistry';
import { GameLoader } from '../Loaders';
import { Progress } from '../Progress';
import type { ProgressData } from '../Progress/progress.types';
import { Game } from './Game';
import { GameSettingsStore } from './GameSettingsStore';
import type { GameConfig } from './game.types';
import { createGameCanvas, drawGameFrame } from './gameCanvas';

export interface GameRuntime {
  stop: () => void;
}

let isStarting = false;
let hasStarted = false;

export async function startGame(config: GameConfig): Promise<GameRuntime> {
  if (isStarting || hasStarted) {
    throw new DOMException('Game: the game has already been started.', 'InvalidStateError');
  }

  if (!config.containerId.trim()) {
    throw new TypeError('Game: containerId must not be empty.');
  }

  const gameContainer = document.getElementById(config.containerId);

  if (!gameContainer) {
    throw new DOMException('Game: game container not found', 'NotFoundError');
  }

  isStarting = true;

  let surface: ReturnType<typeof createGameCanvas> | null = null;
  let mainScene: Main | null = null;
  let gameLoop: GameLoop | null = null;

  try {
    Game.configure(config);

    await GameLoader.loadData();
    const saveFile: ProgressData | null = await Progress.getSaveFile();
    await GameLoader.prepareLevelsFromTitleScreen([
      ...(saveFile ? [saveFile.levelId] : []),
      GameRegistry.getFirstLevelId(),
    ]);
    await GameSettingsStore.load();

    surface = createGameCanvas(gameContainer, Game.containerSizes);
    mainScene = new Main();
    mainScene.startTitleScreen(saveFile);

    const scene = mainScene;
    const gameSurface = surface;
    gameLoop = new GameLoop(
      (delta) => {
        scene.stepEntry(delta);
        Game.input.update();
      },
      () => {
        drawGameFrame(gameSurface, scene);
      },
    );
    gameLoop.start();

    const runtimeLoop = gameLoop;
    const runtimeScene = mainScene;
    const runtimeSurface = surface;
    let isStopped = false;

    const runtime: GameRuntime = {
      stop(): void {
        if (isStopped) {
          return;
        }

        isStopped = true;
        runtimeLoop.stop();
        Game.setLevel(null);
        Game.input.destroy();

        try {
          runtimeScene.destroy();
        } finally {
          runtimeSurface.canvas.remove();
        }
      },
    };

    hasStarted = true;
    return runtime;
  } catch (error) {
    gameLoop?.stop();
    Game.setLevel(null);

    try {
      mainScene?.destroy();
    } finally {
      surface?.canvas.remove();
    }

    throw error;
  } finally {
    isStarting = false;
  }
}
