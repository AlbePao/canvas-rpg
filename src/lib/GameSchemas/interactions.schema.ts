import { z } from 'zod';
import type {
  InteractionConfig,
  InteractionContentConfig,
} from '../../objects/InteractiveObject/interactiveObject.types';

export const createInteractionConfigSchema = (itemKeysSchema: z.ZodType<string>): z.ZodType<InteractionConfig> => {
  const BattleConfigSchema = z.object({
    background: z.string(),
    addsFlag: z.string(),
    team: z.array(
      z
        .object({
          id: z.string(),
          order: z.number().int(),
          name: z.string(),
          level: z.number().int(),
          hp: z.number().int(),
          maxHp: z.number().int(),
          xp: z.number().int(),
          maxXp: z.number().int(),
          mana: z.number().int(),
          equipment: z
            .object({
              weapon: z.string(),
              head: z.string(),
              body: z.string(),
              legs: z.string(),
              feet: z.string(),
            })
            .strict(),
        })
        .strict(),
    ),
    rewardsData: z
      .object({
        text: z.array(z.string()),
        money: z.number().int(),
        itemKeys: z.array(itemKeysSchema),
        experience: z.number().int(),
      })
      .strict(),
  });

  const InteractionContentConfigSchema = z
    .object({
      text: z.array(z.string()),
      requires: z.array(z.string()).optional(),
      bypass: z.array(z.string()).optional(),
      options: z
        .array(
          z.object({
            text: z.string(),
            exclude: z.array(z.string()).optional(),
            include: z.array(z.string()).optional(),
          }),
        )
        .optional(),
      addsFlag: z.string().optional(),
      itemKey: itemKeysSchema.optional(),
      response: z.array(z.string()).optional(),
      battle: BattleConfigSchema.optional(),
    })
    .strict() as z.ZodType<InteractionContentConfig>;

  return z
    .object({
      portraitFrame: z.number().int().nullable().optional(),
      content: z.array(InteractionContentConfigSchema),
    })
    .strict() satisfies z.ZodType<InteractionConfig>;
};
