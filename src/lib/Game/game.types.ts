export interface GameCanvas {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
}

export interface GameCanvasSize {
  canvasWidth: number;
  canvasHeight: number;
}

export interface GameRuntime {
  stop: () => void;
}

export type GameConfig = { containerId: string } & Partial<GameCanvasSize>;

export interface GameSettings {
  battleAnimations: boolean;
  textSpeed: number;
}

export type GameSettingsKey = keyof GameSettings;
