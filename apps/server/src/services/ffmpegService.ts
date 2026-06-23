import ffmpegStatic from 'ffmpeg-static';
import { execa } from 'execa';

const ffmpegPath = String(ffmpegStatic);

if (!ffmpegPath || ffmpegPath === 'null') {
  throw new Error('FFmpeg binary is not available.');
}

export async function runFfmpeg(args: string[]): Promise<void> {
  try {
    await execa(ffmpegPath, ['-hide_banner', '-y', ...args]);
  } catch (error) {
    if (error instanceof Error && 'stderr' in error) {
      const stderr = String((error as { stderr?: unknown }).stderr ?? '');
      throw new Error(stderr || error.message);
    }
    throw error;
  }
}

export async function probeDuration(filePath: string): Promise<number> {
  try {
    const { stdout } = await execa(ffmpegPath, [
      '-hide_banner',
      '-i',
      filePath,
      '-f',
      'null',
      '-'
    ]);
    const match = stdout.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
    if (!match) return 0;
    return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? '');
    const match = stderr.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
    if (!match) return 0;
    return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  }
}
