import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createInteractionConfigSchema } from './interactions.schema';

describe('interaction options', () => {
  const schema = createInteractionConfigSchema(z.enum(['sword']));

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

    expect(result.content[0].options?.[0]).toEqual({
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
