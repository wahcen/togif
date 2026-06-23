import type { BackgroundMode, FitMode, ImageToGifOptions } from '@togif/shared/types';
import { useState } from 'react';
import { createGifFromImages } from '../api/client';
import { DownloadResult } from './DownloadResult';
import { FileDropzone } from './FileDropzone';
import { ReorderableImageList, type ImageItem } from './ReorderableImageList';

function makeItem(file: File): ImageItem {
  return {
    id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
    file,
    previewUrl: URL.createObjectURL(file)
  };
}

export function ImageGifPanel() {
  const [items, setItems] = useState<ImageItem[]>([]);
  const [options, setOptions] = useState<ImageToGifOptions>({
    fps: 10,
    fit: 'contain',
    background: 'transparent',
    backgroundColor: '#ffffff',
    alphaThreshold: 128
  });
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function addFiles(files: File[]) {
    setItems((current) => [...current, ...files.map(makeItem)]);
  }

  function removeItem(id: string) {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return current.filter((entry) => entry.id !== id);
    });
  }

  async function submit() {
    setLoading(true);
    setError(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    try {
      const blob = await createGifFromImages(items.map((item) => item.file), options);
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败。');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <FileDropzone accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.bmp'] }} multiple label="上传多张图片" onFiles={addFiles} />
      <ReorderableImageList items={items} onChange={setItems} onRemove={removeItem} />

      <div className="options-grid">
        <label>
          FPS
          <input type="number" min="1" max="30" value={options.fps} onChange={(event) => setOptions({ ...options, fps: Number(event.target.value) })} />
        </label>
        <label>
          宽度
          <input type="number" min="32" max="1920" placeholder="自动" onChange={(event) => setOptions({ ...options, width: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
        <label>
          高度
          <input type="number" min="32" max="1920" placeholder="自动" onChange={(event) => setOptions({ ...options, height: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
        <label>
          适配方式
          <select value={options.fit} onChange={(event) => setOptions({ ...options, fit: event.target.value as FitMode })}>
            <option value="contain">完整显示</option>
            <option value="cover">填满裁切</option>
            <option value="stretch">拉伸</option>
          </select>
        </label>
        <label>
          背景
          <select value={options.background} onChange={(event) => setOptions({ ...options, background: event.target.value as BackgroundMode })}>
            <option value="transparent">透明</option>
            <option value="solid">纯色</option>
          </select>
        </label>
        <label>
          背景色
          <input type="color" value={options.backgroundColor} onChange={(event) => setOptions({ ...options, backgroundColor: event.target.value })} disabled={options.background !== 'solid'} />
        </label>
      </div>

      <p className="hint">GIF 只支持 1-bit 透明，半透明边缘会被阈值化。</p>
      {error && <p className="error">{error}</p>}
      <button className="primary" type="button" disabled={loading || items.length === 0} onClick={submit}>
        {loading ? '生成中...' : '生成 GIF'}
      </button>
      <DownloadResult url={resultUrl} filename="images.gif" />
    </section>
  );
}
