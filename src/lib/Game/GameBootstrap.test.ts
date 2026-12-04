import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  loadData: vi.fn(),
  prepareLevelsFromTitleScreen: vi.fn(),
  getSaveFile: vi.fn(),
  getFirstLevelId: vi.fn(() => 'starting-level'),
  loadSettings: vi.fn(),
  main: {
    camera: { position: { x: 0, y: 0 } },
    stepEntry: vi.fn(),
    drawBackground: vi.fn(),
    drawObjects: vi.fn(),
    drawForeground: vi.fn(),
    startTitleScreen: vi.fn(),
    destroy: vi.fn(),
  },
}));

vi.mock('../../objects/Main', () => {
  function MockMain(): typeof mocks.main {
    return mocks.main;
  }

  return { Main: vi.fn(MockMain) };
});

vi.mock('../GameRegistry', () => ({
  GameRegistry: { getFirstLevelId: mocks.getFirstLevelId },
}));

vi.mock('../Loaders', () => ({
  GameLoader: {
    loadData: mocks.loadData,
    prepareLevelsFromTitleScreen: mocks.prepareLevelsFromTitleScreen,
  },
}));

vi.mock('../Progress', () => ({
  Progress: { getSaveFile: mocks.getSaveFile },
}));

vi.mock('./GameSettingsStore', () => ({
  GameSettingsStore: {
    settings: { battleAnimations: true, textSpeed: 80 },
    load: mocks.loadSettings,
    update: vi.fn(),
  },
}));

import { Game } from './Game';
import { startGame } from './GameBootstrap';

describe('startGame', () => {
  let scheduledFrames: FrameRequestCallback[];

  beforeEach(() => {
    document.body.replaceChildren();
    scheduledFrames = [];
    vi.clearAllMocks();
    mocks.getSaveFile.mockResolvedValue(null);
    mocks.loadData.mockResolvedValue(undefined);
    mocks.prepareLevelsFromTitleScreen.mockResolvedValue(undefined);
    mocks.loadSettings.mockResolvedValue(undefined);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      scheduledFrames.push(callback);
      return scheduledFrames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          clearRect: vi.fn(),
          save: vi.fn(),
          translate: vi.fn(),
          restore: vi.fn(),
        }) as unknown as CanvasRenderingContext2D,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('checks the container before loading data and returns an idempotent runtime stop handle', async () => {
    await expect(startGame({ containerId: 'missing-container' })).rejects.toMatchObject({ name: 'NotFoundError' });
    expect(mocks.loadData).not.toHaveBeenCalled();

    const container = document.createElement('div');
    container.id = 'game-container';
    document.body.appendChild(container);

    const runtime = await startGame({ containerId: container.id });
    const destroyInput = vi.spyOn(Game.input, 'destroy');

    expect(container.querySelector('#game-canvas')).not.toBeNull();
    expect(mocks.prepareLevelsFromTitleScreen).toHaveBeenCalledWith(['starting-level']);

    runtime.stop();
    runtime.stop();

    expect(container.querySelector('#game-canvas')).toBeNull();
    expect(cancelAnimationFrame).toHaveBeenCalledOnce();
    expect(scheduledFrames).toHaveLength(1);
    expect(mocks.main.destroy).toHaveBeenCalledOnce();
    expect(destroyInput).toHaveBeenCalledOnce();
    await expect(startGame({ containerId: container.id })).rejects.toMatchObject({ name: 'InvalidStateError' });
  });
});
