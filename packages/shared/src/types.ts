export type FitMode = 'contain' | 'cover' | 'stretch';
export type BackgroundMode = 'transparent' | 'solid';
export type QualityPreset = 'high' | 'medium' | 'small';
export type DitherMode = 'bayer' | 'floyd_steinberg' | 'sierra2_4a' | 'none';

export interface ImageToGifOptions {
  fps: number;
  width?: number;
  height?: number;
  fit: FitMode;
  background: BackgroundMode;
  backgroundColor?: string;
  alphaThreshold: number;
}

export interface VideoToGifOptions {
  start: number;
  duration: number;
  fps: number;
  width?: number;
  qualityPreset: QualityPreset;
  dither: DitherMode;
}

export type MattingMode = 'ai' | 'edge-color';

export interface MattingOptions {
  maxWidth?: number;
  frameStep: number;
  alphaThreshold: number;
  qualityPreset: QualityPreset;
  mode: MattingMode;
  backgroundColor: string;
  colorTolerance: number;
  feather: number;
  cleanup: number;
}

export interface ApiError {
  message: string;
}

export interface AdjustOptions {
  brightness: number;
  contrast: number;
  gamma: number;
  saturation: number;
  fps?: number;
  width?: number;
}
