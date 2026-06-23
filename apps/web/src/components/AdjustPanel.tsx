import type { AdjustOptions } from '@togif/shared/types';
import { useState } from 'react';
import { adjustGif } from '../api/client';
import { DownloadResult } from './DownloadResult';
import { FileDropzone } from './FileDropzone';

export function AdjustPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<AdjustOptions>({
    brightness: 0.15,
    contrast: 1.1,
    gamma: 1,
    saturation: 1.1
  });
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!file) return;
    setLoading(true);
    setError(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    try {
      const blob = await adjustGif(file, options);
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败。');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <FileDropzone accept={{ 'image/gif': ['.gif'] }} label="上传 GIF 图片" onFiles={(files) => setFile(files[0] ?? null)} />
      {file && <p className="selected-file">已选择：{file.name}</p>}

      <div className="options-grid">
        <label>
          亮度（-1~1）
          <input type="number" min="-1" max="1" step="0.05" value={options.brightness} onChange={(event) => setOptions({ ...options, brightness: Number(event.target.value) })} />
        </label>
        <label>
          对比度（0~2）
          <input type="number" min="0" max="2" step="0.05" value={options.contrast} onChange={(event) => setOptions({ ...options, contrast: Number(event.target.value) })} />
        </label>
        <label>
          伽马（0.1~5）
          <input type="number" min="0.1" max="5" step="0.05" value={options.gamma} onChange={(event) => setOptions({ ...options, gamma: Number(event.target.value) })} />
        </label>
        <label>
          饱和度（0~3）
          <input type="number" min="0" max="3" step="0.05" value={options.saturation} onChange={(event) => setOptions({ ...options, saturation: Number(event.target.value) })} />
        </label>
        <label>
          帧率（可选）
          <input type="number" min="1" max="30" placeholder="保持原帧率" onChange={(event) => setOptions({ ...options, fps: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
        <label>
          宽度（可选）
          <input type="number" min="32" max="1920" placeholder="原始宽度" onChange={(event) => setOptions({ ...options, width: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
      </div>

      <p className="hint">画面偏暗时：调高亮度（0.1~0.3）或降低伽马（0.7~0.9）；想要更通透可同时调高对比度和饱和度。</p>
      {error && <p className="error">{error}</p>}
      <button className="primary" type="button" disabled={loading || !file} onClick={submit}>
        {loading ? '处理中...' : '提亮 / 调色'}
      </button>
      <DownloadResult url={resultUrl} filename="adjusted.gif" />
    </section>
  );
}
