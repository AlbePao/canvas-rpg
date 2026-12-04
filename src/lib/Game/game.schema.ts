import { z } from 'zod';
import type { GameSettings } from './game.types';

export const GameSettingsSchema = z
  .object({
    battleAnimations: z.boolean(),
    textSpeed: z.number().int().positive(),
  })
  .strict() satisfies z.ZodType<GameSettings>;
