import type { AdjustOptions, ImageToGifOptions, MattingOptions, VideoToGifOptions } from '@togif/shared/types';

async function postForm(endpoint: string, formData: FormData): Promise<Blob> {
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(data?.message ?? '生成失败。');
  }

  return response.blob();
}

export async function createGifFromImages(files: File[], options: ImageToGifOptions): Promise<Blob> {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  formData.append('options', JSON.stringify(options));
  return postForm('/api/gif/from-images', formData);
}

export async function createGifFromVideo(file: File, options: VideoToGifOptions): Promise<Blob> {
  const formData = new FormData();
  formData.append('video', file);
  formData.append('options', JSON.stringify(options));
  return postForm('/api/gif/from-video', formData);
}

export async function createMattedGif(file: File, options: MattingOptions): Promise<Blob> {
  const formData = new FormData();
  formData.append('gif', file);
  formData.append('options', JSON.stringify(options));
  return postForm('/api/gif/matting', formData);
}

export async function adjustGif(file: File, options: AdjustOptions): Promise<Blob> {
  const formData = new FormData();
  formData.append('gif', file);
  formData.append('options', JSON.stringify(options));
  return postForm('/api/gif/adjust', formData);
}
