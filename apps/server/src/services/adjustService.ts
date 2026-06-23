import type { AdjustOptions } from '@togif/shared/types';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { Workspace } from './workspaceService.js';
import { runFfmpeg } from './ffmpegService.js';

export async function adjustGif(
  file: Express.Multer.File,
  options: AdjustOptions,
  workspace: Workspace
): Promise<string> {
  await mkdir(workspace.output, { recursive: true });
  const palette = path.join(workspace.output, 'adjust-palette.png');
  const output = path.join(workspace.output, 'adjusted.gif');

  const scale = options.width ? `,scale=${options.width}:-1:flags=lanczos` : '';
  const fps = options.fps ? `,fps=${options.fps}` : '';
  const eq = `eq=brightness=${options.brightness}:contrast=${options.contrast}:gamma=${options.gamma}:saturation=${options.saturation}`;

  await runFfmpeg([
    '-i',
    file.path,
    '-vf',
    `${eq}${scale}${fps},split[s0][s1];[s0]palettegen=reserve_transparent=1[p];[s1][p]paletteuse=alpha_threshold=128`,
    '-loop',
    '0',
    output
  ]);

  return output;
}
