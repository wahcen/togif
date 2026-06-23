import type { DitherMode, QualityPreset, VideoToGifOptions } from '@togif/shared/types';
import { useState } from 'react';
import { createGifFromVideo } from '../api/client';
import { DownloadResult } from './DownloadResult';
import { FileDropzone } from './FileDropzone';

export function VideoGifPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<VideoToGifOptions>({
    start: 0,
    duration: 3,
    fps: 12,
    qualityPreset: 'medium',
    dither: 'sierra2_4a'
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
      const blob = await createGifFromVideo(file, options);
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败。');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <FileDropzone accept={{ 'video/*': ['.mp4', '.mov', '.webm', '.mkv', '.avi'] }} label="上传视频文件" onFiles={(files) => setFile(files[0] ?? null)} />
      {file && <p className="selected-file">已选择：{file.name}</p>}

      <div className="options-grid">
        <label>
          开始时间（秒）
          <input type="number" min="0" step="0.1" value={options.start} onChange={(event) => setOptions({ ...options, start: Number(event.target.value) })} />
        </label>
        <label>
          截取时长（秒）
          <input type="number" min="0.2" max="30" step="0.1" value={options.duration} onChange={(event) => setOptions({ ...options, duration: Number(event.target.value) })} />
        </label>
        <label>
          FPS
          <input type="number" min="1" max="30" value={options.fps} onChange={(event) => setOptions({ ...options, fps: Number(event.target.value) })} />
        </label>
        <label>
          最大宽度
          <input type="number" min="64" max="1280" placeholder="按预设" onChange={(event) => setOptions({ ...options, width: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
        <label>
          压缩预设
          <select value={options.qualityPreset} onChange={(event) => setOptions({ ...options, qualityPreset: event.target.value as QualityPreset })}>
            <option value="high">高清</option>
            <option value="medium">均衡</option>
            <option value="small">小体积</option>
          </select>
        </label>
        <label>
          抖动算法
          <select value={options.dither} onChange={(event) => setOptions({ ...options, dither: event.target.value as DitherMode })}>
            <option value="sierra2_4a">Sierra</option>
            <option value="floyd_steinberg">Floyd Steinberg</option>
            <option value="bayer">Bayer</option>
            <option value="none">无</option>
          </select>
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="primary" type="button" disabled={loading || !file} onClick={submit}>
        {loading ? '生成中...' : '视频生成 GIF'}
      </button>
      <DownloadResult url={resultUrl} filename="video.gif" />
    </section>
  );
}
