import type { MattingOptions } from '@togif/shared/types';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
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

function parseHexColor(color: string) {
  return {
    r: Number.parseInt(color.slice(1, 3), 16),
    g: Number.parseInt(color.slice(3, 5), 16),
    b: Number.parseInt(color.slice(5, 7), 16)
  };
}

function colorDistance(data: Buffer, offset: number, background: { r: number; g: number; b: number }) {
  const dr = data[offset] - background.r;
  const dg = data[offset + 1] - background.g;
  const db = data[offset + 2] - background.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function isBackgroundLike(data: Buffer, offset: number, background: { r: number; g: number; b: number }, tolerance: number) {
  return colorDistance(data, offset, background) <= tolerance && data[offset + 3] > 0;
}

async function removeEdgeConnectedColorBackground(source: string, target: string, options: MattingOptions): Promise<void> {
  const image = sharp(source).ensureAlpha();
  const metadata = await image.metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width === 0 || height === 0) throw new Error('无法读取 GIF 帧尺寸。');

  const data = await image.raw().toBuffer();
  const background = parseHexColor(options.backgroundColor);
  const tolerance = options.colorTolerance * 2.2;
  const total = width * height;
  const opaque = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) opaque[i] = data[i * 4 + 3] > 0 ? 1 : 0;

  const visited = new Uint8Array(total);
  const queue: number[] = [];

  function enqueue(x: number, y: number) {
    const index = y * width + x;
    if (visited[index]) return;
    if (!opaque[index]) return;
    if (!isBackgroundLike(data, index * 4, background, tolerance)) return;
    visited[index] = 1;
    queue.push(index);
  }

  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const index = queue[cursor];
    const x = index % width;
    const y = Math.floor(index / width);
    data[index * 4 + 3] = 0;
    opaque[index] = 0;
    if (x > 0) enqueue(x - 1, y);
    if (x < width - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < height - 1) enqueue(x, y + 1);
  }

  if (options.cleanup > 0) {
    cleanupSmallBackgroundRegions(data, opaque, width, height, background, tolerance, options.cleanup);
  }

  if (options.feather > 0) {
    featherAlpha(data, opaque, width, height, options.feather);
  }

  await sharp(data, { raw: { width, height, channels: 4 } }).png().toFile(target);
}

function cleanupSmallBackgroundRegions(
  data: Buffer,
  opaque: Uint8Array,
  width: number,
  height: number,
  background: { r: number; g: number; b: number },
  tolerance: number,
  maxSize: number
) {
  const total = width * height;
  const visited = new Uint8Array(total);

  for (let start = 0; start < total; start += 1) {
    if (!opaque[start] || visited[start]) continue;
    if (!isBackgroundLike(data, start * 4, background, tolerance)) {
      visited[start] = 1;
      continue;
    }

    const region: number[] = [];
    const stack = [start];
    visited[start] = 1;
    let touchesTransparent = false;

    while (stack.length > 0) {
      const index = stack.pop()!;
      region.push(index);
      const x = index % width;
      const y = Math.floor(index / width);

      const neighbors = [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        y > 0 ? index - width : -1,
        y < height - 1 ? index + width : -1
      ];

      for (const neighbor of neighbors) {
        if (neighbor < 0) {
          touchesTransparent = true;
          continue;
        }
        if (!opaque[neighbor]) {
          touchesTransparent = true;
          continue;
        }
        if (visited[neighbor]) continue;
        if (!isBackgroundLike(data, neighbor * 4, background, tolerance)) continue;
        visited[neighbor] = 1;
        stack.push(neighbor);
      }
    }

    if (touchesTransparent && region.length <= maxSize) {
      for (const index of region) {
        data[index * 4 + 3] = 0;
        opaque[index] = 0;
      }
    }
  }
}

function featherAlpha(data: Buffer, opaque: Uint8Array, width: number, height: number, passes: number) {
  for (let pass = 0; pass < passes; pass += 1) {
    const snapshot = Buffer.from(data);
    const opaqueSnapshot = Uint8Array.from(opaque);

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        if (!opaqueSnapshot[index]) continue;

        let transparentNeighbors = 0;
        if (x > 0 && !opaqueSnapshot[index - 1]) transparentNeighbors += 1;
        if (x < width - 1 && !opaqueSnapshot[index + 1]) transparentNeighbors += 1;
        if (y > 0 && !opaqueSnapshot[index - width]) transparentNeighbors += 1;
        if (y < height - 1 && !opaqueSnapshot[index + width]) transparentNeighbors += 1;

        if (transparentNeighbors > 0) {
          const offset = index * 4;
          const factor = Math.max(0, 1 - transparentNeighbors * 0.35);
          data[offset + 3] = Math.round(snapshot[offset + 3] * factor);
          if (data[offset + 3] < 24) {
            data[offset + 3] = 0;
            opaque[index] = 0;
          }
        }
      }
    }
  }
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

  const removeBackground =
    options.mode === 'ai'
      ? ((await import('@imgly/background-removal-node')) as RemoveBackgroundModule).removeBackground
      : undefined;
  const processedDir = path.join(workspace.root, 'matted');
  await mkdir(processedDir, { recursive: true });

  for (let index = 0; index < frameNames.length; index += 1) {
    const sourceIndex = Math.floor(index / options.frameStep) * options.frameStep;
    const source = path.join(workspace.frames, frameNames[Math.min(sourceIndex, frameNames.length - 1)]);
    const target = path.join(processedDir, `frame-${String(index).padStart(5, '0')}.png`);
    if (options.mode === 'edge-color') {
      await removeEdgeConnectedColorBackground(source, target, options);
    } else {
      const blob = await removeBackground!(pathToFileURL(source).href, {
        publicPath: backgroundRemovalPublicPath,
        output: { format: 'image/png' }
      });
      await writeFile(target, await blobToBuffer(blob));
    }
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
