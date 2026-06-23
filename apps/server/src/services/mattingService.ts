import type { MattingOptions } from '@togif/shared/types';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Workspace } from './workspaceService.js';
import { runFfmpeg } from './ffmpegService.js';

type RemoveBackgroundModule = {
  removeBackground: (input: string | Blob, options?: Record<string, unknown>) => Promise<Blob>;
};

const presetFps = {
  high: 15,
  medium: 12,
  small: 8
};

const require = createRequire(import.meta.url);
const backgroundRemovalEntryPath = require.resolve('@imgly/background-removal-node');
const backgroundRemovalPublicPath = `${pathToFileURL(path.dirname(backgroundRemovalEntryPath)).href}/`;

async function blobToBuffer(blob: Blob): Promise<Buffer> {
  return Buffer.from(await blob.arrayBuffer());
}

export async function createMattedGif(
  file: Express.Multer.File,
  options: MattingOptions,
  workspace: Workspace
): Promise<string> {
  await mkdir(workspace.frames, { recursive: true });
  await mkdir(workspace.output, { recursive: true });

  const framePattern = path.join(workspace.frames, 'source-%05d.png');
  const scale = options.maxWidth ? `scale='min(${options.maxWidth},iw)':-1:flags=lanczos,` : '';
  await runFfmpeg(['-i', file.path, '-vf', `${scale}fps=${presetFps[options.qualityPreset]}`, framePattern]);

  const frameNames = (await readdir(workspace.frames))
    .filter((name) => name.startsWith('source-') && name.endsWith('.png'))
    .sort();

  if (frameNames.length === 0) {
    throw new Error('无法从 GIF 中提取帧。');
  }
  if (frameNames.length > 300) {
    throw new Error('GIF 帧数过多，请先压缩或缩短动画。');
  }

  const { removeBackground } = (await import('@imgly/background-removal-node')) as RemoveBackgroundModule;
  const processedDir = path.join(workspace.root, 'matted');
  await mkdir(processedDir, { recursive: true });

  for (let index = 0; index < frameNames.length; index += 1) {
    const sourceIndex = Math.floor(index / options.frameStep) * options.frameStep;
    const source = path.join(workspace.frames, frameNames[Math.min(sourceIndex, frameNames.length - 1)]);
    const target = path.join(processedDir, `frame-${String(index).padStart(5, '0')}.png`);
    const blob = await removeBackground(pathToFileURL(source).href, {
      publicPath: backgroundRemovalPublicPath,
      output: { format: 'image/png' }
    });
    await writeFile(target, await blobToBuffer(blob));
  }

  const palette = path.join(workspace.output, 'matting-palette.png');
  const output = path.join(workspace.output, 'matting.gif');
  const inputPattern = path.join(processedDir, 'frame-%05d.png');

  await runFfmpeg([
    '-framerate',
    String(presetFps[options.qualityPreset]),
    '-i',
    inputPattern,
    '-vf',
    'palettegen=reserve_transparent=1',
    palette
  ]);

  await runFfmpeg([
    '-framerate',
    String(presetFps[options.qualityPreset]),
    '-i',
    inputPattern,
    '-i',
    palette,
    '-lavfi',
    `paletteuse=alpha_threshold=${options.alphaThreshold}`,
    '-loop',
    '0',
    output
  ]);

  return output;
}
