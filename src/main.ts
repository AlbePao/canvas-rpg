import { Game } from './lib/Game';
import './style.css';

const CONTAINER_ID = 'game-container';

// Initialize and start the game
Game.initializeGame({ containerId: CONTAINER_ID }).catch((error: unknown) => {
  console.error('Failed to initialize game:', error);

  // Make a failed startup visible to the player instead of leaving an empty page
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = 'The game could not be started. Please reload the page.';
  document.getElementById(CONTAINER_ID)?.replaceChildren(message);
});
