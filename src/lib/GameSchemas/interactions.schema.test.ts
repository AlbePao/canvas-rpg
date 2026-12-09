import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createInteractionConfigSchema } from './interactions.schema';

describe('interaction options', () => {
  const schema = createInteractionConfigSchema(z.enum(['sword']), z.enum(['background']));

  it('preserves the key, conditions and outcome of a JSON option', () => {
    const result = schema.parse({
      content: [
        {
          text: ['Choose'],
          options: [
            {
              key: 'take_sword',
              text: 'Take',
              response: ['Here'],
              addsFlag: 'GOT_SWORD',
              itemKey: 'sword',
              include: ['MET_NPC'],
              exclude: ['GOT_SWORD'],
            },
          ],
        },
      ],
    });

    expect(result.content[0]?.options?.[0]).toEqual({
      key: 'take_sword',
      text: 'Take',
      include: ['MET_NPC'],
      exclude: ['GOT_SWORD'],
      payload: { response: ['Here'], addsFlag: 'GOT_SWORD', itemKey: 'sword' },
    });
  });

  it('rejects invalid item references and unknown option fields', () => {
    expect(
      schema.safeParse({ content: [{ text: [], options: [{ key: 'take', text: 'Take', itemKey: 'missing' }] }] })
        .success,
    ).toBe(false);
    expect(
      schema.safeParse({ content: [{ text: [], options: [{ key: 'take', text: 'Take', typo: true }] }] }).success,
    ).toBe(false);
  });
});

describe('interaction content', () => {
  const schema = createInteractionConfigSchema(z.enum(['sword']), z.enum(['background']));
  const battle = {
    background: 'background',
    addsFlag: 'WON',
    team: [],
    rewardsData: { text: [], money: 0, itemKeys: [], experience: 0 },
  };
  const options = [{ key: 'yes', text: 'Yes', response: ['Here'], addsFlag: 'GOT_SWORD', itemKey: 'sword' }];

  it.each([
    { text: ['Hello'] },
    { text: ['Here'], addsFlag: 'GOT_SWORD', itemKey: 'sword' },
    { text: ['Choose'], options },
    { text: ['Fight'], battle },
  ])('accepts supported content: %j', (content) => {
    expect(schema.safeParse({ content: [content] }).success).toBe(true);
  });

  it.each([
    { text: [], options, addsFlag: 'GOT_SWORD' },
    { text: [], options, itemKey: 'sword' },
    { text: [], options, battle },
    { text: [], battle, addsFlag: 'GOT_SWORD' },
    { text: [], battle, itemKey: 'sword' },
    { text: [], response: ['Unused'] },
    { text: [], battle: { ...battle, unexpected: true } },
  ])('rejects unsupported content: %j', (content) => {
    expect(schema.safeParse({ content: [content] }).success).toBe(false);
  });
});
