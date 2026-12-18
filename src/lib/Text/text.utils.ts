import { Sprite } from '../../objects/Sprite';
import { TEXT_BOX_CHARACTER_OFFSET_X } from '../../objects/TextBox/textBox.constants';
import { GameRegistry } from '../GameRegistry';
import { CHAR_SPACING, WORD_SPACING } from './text.constants';
import type { Line, Word } from './text.types';

export function createSpriteTextLines(strings: string[], idPrefix: string): Line[] {
  return strings.map(createTextLayout(idPrefix));
}

export function createSpriteTextLine(text: string, idPrefix: string): Line {
  return createTextLayout(idPrefix)(text);
}

function createTextLayout(idPrefix: string): (text: string) => Line {
  const { chars, assets } = GameRegistry;
  let font: ReturnType<typeof assets.get> | undefined;
  return (text) => {
    let finalCharIndex = 0;
    let width = 0;
    const words = text.split(' ').map((word) => {
      let wordWidth = 0;
      const wordChars = word.split('').map((char) => {
        const { frame, width: charWidth } = chars.get(char);
        wordWidth += charWidth;
        return {
          width: charWidth,
          sprite: Sprite.fromAsset((font ??= assets.get('font')), { id: `${idPrefix}-char-${char}`, frame }),
        };
      });
      finalCharIndex += wordChars.length;
      width += wordWidth + wordChars.length * CHAR_SPACING + WORD_SPACING;
      return { wordWidth, chars: wordChars };
    });
    return { words, finalCharIndex, width };
  };
}

export function drawTextWord(
  ctx: CanvasRenderingContext2D,
  { chars }: Word,
  x: number,
  y: number,
  visibleCount = chars.length,
): number {
  const end = Math.min(visibleCount, chars.length);
  let cursor = x;
  for (const [index, { sprite, width }] of chars.entries()) {
    if (index >= end) {
      break;
    }
    sprite.draw(ctx, cursor - TEXT_BOX_CHARACTER_OFFSET_X, y);
    cursor += width + CHAR_SPACING;
  }
  return cursor - x + WORD_SPACING;
}

// Draws a single line of sprite-text and returns the width in pixel of the drawn text
export function drawTextLine(
  ctx: CanvasRenderingContext2D,
  words: Word[],
  drawPositionX: number,
  drawPositionY: number,
): number {
  let currentX = drawPositionX;

  for (const word of words) {
    currentX += drawTextWord(ctx, word, currentX, drawPositionY);
  }

  return currentX - drawPositionX;
}
