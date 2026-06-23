import type { MattingOptions, QualityPreset } from '@togif/shared/types';
import { useState } from 'react';
import { createMattedGif } from '../api/client';
import { DownloadResult } from './DownloadResult';
import { FileDropzone } from './FileDropzone';

export function MattingPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<MattingOptions>({
    frameStep: 1,
    alphaThreshold: 128,
    qualityPreset: 'medium'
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
      const blob = await createMattedGif(file, options);
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : '抠图失败。');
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
          最大宽度
          <input type="number" min="64" max="1024" placeholder="原始宽度" onChange={(event) => setOptions({ ...options, maxWidth: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
        <label>
          帧步长
          <input type="number" min="1" max="10" value={options.frameStep} onChange={(event) => setOptions({ ...options, frameStep: Number(event.target.value) })} />
        </label>
        <label>
          透明阈值
          <input type="number" min="0" max="255" value={options.alphaThreshold} onChange={(event) => setOptions({ ...options, alphaThreshold: Number(event.target.value) })} />
        </label>
        <label>
          质量预设
          <select value={options.qualityPreset} onChange={(event) => setOptions({ ...options, qualityPreset: event.target.value as QualityPreset })}>
            <option value="high">高清</option>
            <option value="medium">均衡</option>
            <option value="small">小体积</option>
          </select>
        </label>
      </div>

      <p className="hint">智能抠图会逐帧处理 GIF，素材越大越慢，边缘可能出现轻微闪烁。</p>
      {error && <p className="error">{error}</p>}
      <button className="primary" type="button" disabled={loading || !file} onClick={submit}>
        {loading ? '抠图中...' : '智能抠图'}
      </button>
      <DownloadResult url={resultUrl} filename="matting.gif" />
    </section>
  );
}
