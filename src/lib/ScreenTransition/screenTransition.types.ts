export type TransitionName = 'fadeWhite' | 'fadeBlack' | 'none';

export type ScreenTransitionCallback = () => void | Promise<void>;

export interface ScreenTransitionConfig {
  transition: TransitionName;
}
