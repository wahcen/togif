import type { VideoToGifOptions } from '@togif/shared/types';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { Workspace } from './workspaceService.js';
import { probeDuration, runFfmpeg } from './ffmpegService.js';

const presetWidths = {
  high: 720,
  medium: 540,
  small: 360
};

const presetFpsMax = {
  high: 15,
  medium: 12,
  small: 8
};

function scaleFilter(width: number): string {
  return `scale=${width}:-1:flags=lanczos`;
}

export async function createGifFromVideo(
  file: Express.Multer.File,
  options: VideoToGifOptions,
  workspace: Workspace
): Promise<string> {
  const duration = await probeDuration(file.path);
  if (duration > 0 && options.start >= duration) {
    throw new Error('开始时间超出了视频时长。');
  }

  const effectiveDuration = duration > 0 ? Math.min(options.duration, duration - options.start) : options.duration;
  const width = options.width ?? presetWidths[options.qualityPreset];
  const fps = Math.min(options.fps, presetFpsMax[options.qualityPreset]);

  await mkdir(workspace.output, { recursive: true });
  const palette = path.join(workspace.output, 'video-palette.png');
  const output = path.join(workspace.output, 'video.gif');
  const filter = `fps=${fps},${scaleFilter(width)}`;

  await runFfmpeg([
    '-ss',
    String(options.start),
    '-t',
    String(effectiveDuration),
    '-i',
    file.path,
    '-vf',
    `${filter},palettegen=stats_mode=diff`,
    palette
  ]);

  await runFfmpeg([
    '-ss',
    String(options.start),
    '-t',
    String(effectiveDuration),
    '-i',
    file.path,
    '-i',
    palette,
    '-lavfi',
    `${filter} [x]; [x][1:v] paletteuse=dither=${options.dither}`,
    '-loop',
    '0',
    output
  ]);

  return output;
}
