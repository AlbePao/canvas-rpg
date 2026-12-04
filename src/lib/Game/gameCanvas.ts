import type { Main } from '../../objects/Main';
import type { GameCanvasSize } from './game.types';

export interface GameCanvas {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
}

export function createGameCanvas(container: HTMLElement, size: GameCanvasSize): GameCanvas {
  const { canvasWidth, canvasHeight } = size;
  const scale = 3.5;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('id', 'game-canvas');
  canvas.setAttribute('width', `${canvasWidth}`);
  canvas.setAttribute('height', `${canvasHeight}`);
  canvas.style.width = `${canvasWidth * scale}px`;
  canvas.style.height = `${canvasHeight * scale}px`;
  canvas.style.backgroundColor = '#333';
  canvas.style.imageRendering = 'pixelated';

  const context = canvas.getContext('2d');

  if (!context) {
    throw new DOMException('Game: canvas context is not defined', 'NotSupportedError');
  }

  container.style.width = `${canvasWidth * scale}px`;
  container.style.height = `${canvasHeight * scale}px`;
  container.appendChild(canvas);

  return { canvas, context };
}

export function drawGameFrame({ canvas, context }: GameCanvas, mainScene: Main): void {
  context.clearRect(0, 0, canvas.width, canvas.height);
  mainScene.drawBackground(context);
  context.save();

  try {
    context.translate(Math.floor(mainScene.camera.position.x), Math.floor(mainScene.camera.position.y));
    mainScene.drawObjects(context);
  } finally {
    context.restore();
  }

  mainScene.drawForeground(context);
}
