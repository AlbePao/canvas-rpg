import { GameRegistry } from '../GameRegistry';
import { ConfigLoader } from './ConfigLoader';
import { LevelLoader } from './LevelLoader';
import { HttpResourceFetcher } from './ResourceFetcher';

/**
 * GameLoader: Dynamically loads and validates game data definitions from individual JSON files
 * Each definition has its own JSON file in public/json/
 * Provides type-safe access to all available data definitions through GameRegistry
 */

const fetcher = new HttpResourceFetcher();
const configLoader = new ConfigLoader(fetcher);
const levelLoader = new LevelLoader(fetcher, GameRegistry.levels);

export const GameLoader = {
  async loadData(): Promise<void> {
    const { levelSchemas } = await configLoader.loadAll();
    levelLoader.initialize(levelSchemas);
  },

  async prepareLevelsFromTitleScreen(startLevelIds: string[]): Promise<void> {
    await levelLoader.loadLevelsFromTitleScreen(startLevelIds);
  },

  async retainLevelNeighborhood(levelId: string): Promise<void> {
    await levelLoader.retainLevelNeighborhood(levelId);
  },

  async prepareLevelTransition(fromLevelId: string, toLevelId: string): Promise<void> {
    await levelLoader.retainLevelNeighborhood(toLevelId, fromLevelId);
  },
} as const;
