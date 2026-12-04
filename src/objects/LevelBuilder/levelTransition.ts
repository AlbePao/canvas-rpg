import { Events } from '../../lib/Events';
import { GameLoader } from '../../lib/Loaders';
import { ScreenTransition } from '../../lib/ScreenTransition';
import type { Level } from '../Level/Level';
import { CHANGE_LEVEL } from '../Level/level.constants';

interface LevelTransitionConfig {
  fromLevelId: string;
  toLevelId: string;
  // Called after the next level's data is ready, so the new level is only built once it can be
  createLevel: () => Level;
  // Called when loading or building the next level fails, so the caller can allow a new attempt
  onFailure: () => void;
}

// Fades the screen out, loads the next level's data, then hands the new level over through CHANGE_LEVEL
export function startLevelTransition({ fromLevelId, toLevelId, createLevel, onFailure }: LevelTransitionConfig): void {
  new ScreenTransition(async () => {
    try {
      await GameLoader.prepareLevelTransition(fromLevelId, toLevelId);
      Events.emit<Level>(CHANGE_LEVEL, createLevel());
    } catch (error) {
      onFailure();
      throw error;
    }
  });
}
