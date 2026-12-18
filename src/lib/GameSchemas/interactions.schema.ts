import { z } from 'zod';
import type { BattleConfig, BattleRewardsData } from '../../objects/Battle/battle.types';
import type {
  InteractionConfig,
  InteractionContentConfig,
} from '../../objects/InteractiveObject/interactiveObject.types';
import type { SelectionOption } from '../../objects/SelectionBox/selectionBox.types';
import type { TeamMember } from '../TeamMembers/teamMembers.types';

const contentFields = {
  text: z.array(z.string()),
  requires: z.array(z.string()).optional(),
  bypass: z.array(z.string()).optional(),
};

function dialogueConfig(content: z.ZodType<InteractionContentConfig>): z.ZodType<InteractionConfig> {
  return z.strictObject({
    portraitFrame: z.int().nullable().optional(),
    content: z.array(content),
  });
}

function basicContent(itemKey: z.ZodType<string>): z.ZodType<InteractionContentConfig> {
  return z.strictObject({ ...contentFields, addsFlag: z.string().optional(), itemKey: itemKey.optional() });
}

export function createChestInteractionConfigSchema(itemKey: z.ZodType<string>): z.ZodType<InteractionConfig> {
  return dialogueConfig(basicContent(itemKey));
}

export const createInteractionConfigSchema = (
  itemKeysSchema: z.ZodType<string>,
  assetKeysSchema: z.ZodType<string>,
): z.ZodType<InteractionConfig> => {
  const SelectionOptionSchema = z
    .strictObject({
      key: z.string(),
      text: z.string(),
      response: z.array(z.string()).optional(),
      addsFlag: z.string().optional(),
      itemKey: itemKeysSchema.optional(),
      exclude: z.array(z.string()).optional(),
      include: z.array(z.string()).optional(),
    })
    .transform(({ response, addsFlag, itemKey, ...option }): SelectionOption => ({
      ...option,
      payload: { response, addsFlag, itemKey },
    })) satisfies z.ZodType<SelectionOption>;

  const BattleConfigSchema = z.strictObject({
    background: assetKeysSchema,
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
            .strict() satisfies z.ZodType<TeamMember['equipment']>,
        })
        .strict() satisfies z.ZodType<TeamMember>,
    ),
    rewardsData: z
      .object({
        text: z.array(z.string()),
        money: z.number().int(),
        itemKeys: z.array(itemKeysSchema),
        experience: z.number().int(),
      })
      .strict() satisfies z.ZodType<BattleRewardsData>,
  }) satisfies z.ZodType<BattleConfig>;

  const InteractionContentConfigSchema = z.union([
    basicContent(itemKeysSchema),
    z.strictObject({
      ...contentFields,
      options: z.array(SelectionOptionSchema),
    }) satisfies z.ZodType<InteractionContentConfig>,
    z.strictObject({
      ...contentFields,
      battle: BattleConfigSchema,
    }) satisfies z.ZodType<InteractionContentConfig>,
  ]) satisfies z.ZodType<InteractionContentConfig>;

  return dialogueConfig(InteractionContentConfigSchema);
};
