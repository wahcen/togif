import type { ImageToGifOptions } from '@togif/shared/types';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import type { Workspace } from './workspaceService.js';
import { runFfmpeg } from './ffmpegService.js';

function sharpBackground(options: ImageToGifOptions) {
  if (options.background === 'transparent') return { r: 0, g: 0, b: 0, alpha: 0 };
  const color = options.backgroundColor ?? '#ffffff';
  return {
    r: Number.parseInt(color.slice(1, 3), 16),
    g: Number.parseInt(color.slice(3, 5), 16),
    b: Number.parseInt(color.slice(5, 7), 16),
    alpha: 1
  };
}

export async function createGifFromImages(
  files: Express.Multer.File[],
  options: ImageToGifOptions,
  workspace: Workspace
): Promise<string> {
  if (files.length < 1) {
    throw new Error('请至少上传一张图片。');
  }
  if (files.length > 200) {
    throw new Error('图片数量不能超过 200 张。');
  }

  await mkdir(workspace.frames, { recursive: true });
  const firstMeta = await sharp(files[0].path).metadata();
  const width = options.width ?? firstMeta.width ?? 512;
  const height = options.height ?? firstMeta.height ?? 512;

  await Promise.all(
    files.map(async (file, index) => {
      let image = sharp(file.path).rotate().ensureAlpha();
      if (options.fit === 'stretch') {
        image = image.resize(width, height, { fit: 'fill' });
      } else {
        image = image.resize(width, height, {
          fit: options.fit,
          background: sharpBackground(options)
        });
      }
      await image.png().toFile(path.join(workspace.frames, `frame-${String(index).padStart(5, '0')}.png`));
    })
  );

  await mkdir(workspace.output, { recursive: true });
  const palette = path.join(workspace.output, 'palette.png');
  const output = path.join(workspace.output, 'images.gif');
  const inputPattern = path.join(workspace.frames, 'frame-%05d.png');

  await runFfmpeg([
    '-framerate',
    String(options.fps),
    '-i',
    inputPattern,
    '-vf',
    'palettegen=reserve_transparent=1',
    palette
  ]);

  await runFfmpeg([
    '-framerate',
    String(options.fps),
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
