import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Events } from '../../lib/Events';
import { Game } from '../../lib/Game';
import { GameRegistry } from '../../lib/GameRegistry';
import { SCREEN_TRANSITION_START } from '../../lib/ScreenTransition/screenTransition.constants';
import { createAsciiFontFixture, loadTestImage } from '../../test/assetFixtures';
import { PauseMenu } from './PauseMenu';
import { PAUSE_MENU_ITEMS, PAUSE_OFF, PAUSE_SAVE_GAME, PAUSE_SUB_MENU_OPEN } from './pauseMenu.constants';

function pressKey(menu: PauseMenu, code: string): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { code }));
  menu.step(16.67);
  document.dispatchEvent(new KeyboardEvent('keyup', { code }));
  Game.input.update();
}

describe('PauseMenu', () => {
  beforeAll(async () => {
    const resource = await loadTestImage();
    GameRegistry.assets.load({ arrows: { resource }, backdrop: { resource }, font: { resource } });
    GameRegistry.arrowDirections.load({ up: 0, right: 0, down: 0, left: 0 });
    GameRegistry.chars.load(createAsciiFontFixture());
  });

  it.each([
    ['inventory', SCREEN_TRANSITION_START, 1],
    ['team', SCREEN_TRANSITION_START, 1],
    ['save', PAUSE_SAVE_GAME, 1],
    ['settings', PAUSE_SUB_MENU_OPEN, 1],
    ['exit', PAUSE_OFF, 2],
  ])('handles repeated confirmation of %s according to its input lock', (key, event, expectedCalls) => {
    const container = document.createElement('div');
    container.id = 'pause-menu-test';
    document.body.appendChild(container);
    Game.configure({ containerId: container.id });
    const menu = new PauseMenu();
    const onAction = vi.fn();
    Events.on(event, menu, onAction);

    try {
      const optionIndex = PAUSE_MENU_ITEMS.findIndex((option) => option.key === key);
      expect(optionIndex).toBeGreaterThanOrEqual(0);
      for (let i = 0; i < optionIndex; i += 1) {
        pressKey(menu, 'ArrowDown');
      }

      pressKey(menu, 'Enter');
      expect(onAction).toHaveBeenCalledOnce();
      pressKey(menu, 'Enter');
      expect(onAction).toHaveBeenCalledTimes(expectedCalls);
    } finally {
      menu.destroy();
      container.remove();
      window.dispatchEvent(new Event('blur'));
    }
  });
});
