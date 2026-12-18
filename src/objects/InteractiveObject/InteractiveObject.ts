import { GameObject } from '../../lib/GameObject';
import { StoryFlags } from '../../lib/StoryFlags';
import { TextBox } from '../TextBox';
import type { TextBoxConfig } from '../TextBox/textBox.types';
import type {
  InteractionContent,
  InteractionContentConfig,
  InteractionPayload,
  InteractiveObjectConfig,
} from './interactiveObject.types';

export abstract class InteractiveObject extends GameObject {
  private readonly _textContent: InteractionContentConfig[];
  private readonly _textPortraitFrame: number | null;

  constructor(config: InteractiveObjectConfig) {
    super(config);

    const { interactionConfig: { content = [], portraitFrame = null } = { content: [] } } = config;

    // Say something when talking
    this._textContent = content;
    this._textPortraitFrame = portraitFrame;
  }

  protected getContent(): InteractionContent | null {
    if (this._textContent.length === 0) {
      return null;
    }

    const match = StoryFlags.getRelevantScenario(this._textContent);

    if (!match) {
      console.warn('No matches found in this list!', this._textContent);
      return null;
    }

    const { text, options = [], addsFlag, itemKey, battle } = match;

    const payload: InteractionPayload = { addsFlag, itemKey, battle };

    return {
      portraitFrame: this._textPortraitFrame,
      text,
      options,
      payload,
    };
  }

  protected createDialogue(config: Pick<TextBoxConfig, 'text' | 'portraitFrame' | 'autoClose'>): TextBox {
    return new TextBox({ id: `text-box-for-${this.id}`, ...config });
  }

  protected applyInteractionFlag({ addsFlag }: InteractionPayload): void {
    if (addsFlag) {
      StoryFlags.add(addsFlag);
    }
  }
}
