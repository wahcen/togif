import type { MattingMode, MattingOptions, QualityPreset } from '@togif/shared/types';
import { useState } from 'react';
import { createMattedGif } from '../api/client';
import { DownloadResult } from './DownloadResult';
import { FileDropzone } from './FileDropzone';

export function MattingPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<MattingOptions>({
    frameStep: 1,
    alphaThreshold: 128,
    qualityPreset: 'medium',
    mode: 'edge-color',
    backgroundColor: '#ffffff',
    colorTolerance: 32,
    feather: 1,
    cleanup: 16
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
          抠图模式
          <select value={options.mode} onChange={(event) => setOptions({ ...options, mode: event.target.value as MattingMode })}>
            <option value="edge-color">边缘白底/纯色背景</option>
            <option value="ai">AI 主体识别</option>
          </select>
        </label>
        <label>
          背景色
          <input type="color" value={options.backgroundColor} onChange={(event) => setOptions({ ...options, backgroundColor: event.target.value })} disabled={options.mode !== 'edge-color'} />
        </label>
        <label>
          颜色容差
          <input type="number" min="0" max="120" value={options.colorTolerance} onChange={(event) => setOptions({ ...options, colorTolerance: Number(event.target.value) })} disabled={options.mode !== 'edge-color'} />
        </label>
        <label>
          边缘羽化
          <input type="number" min="0" max="5" value={options.feather} onChange={(event) => setOptions({ ...options, feather: Number(event.target.value) })} disabled={options.mode !== 'edge-color'} />
        </label>
        <label>
          残留清理
          <input type="number" min="0" max="200" value={options.cleanup} onChange={(event) => setOptions({ ...options, cleanup: Number(event.target.value) })} disabled={options.mode !== 'edge-color'} />
        </label>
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

      <p className="hint">
        边缘白底模式只移除从画布边缘连通的背景色，适合白底/纯色底角色图。灰色噪点清不掉时：调高颜色容差、调高残留清理；边缘有毛刺时：调高边缘羽化。
      </p>
      {error && <p className="error">{error}</p>}
      <button className="primary" type="button" disabled={loading || !file} onClick={submit}>
        {loading ? '抠图中...' : '智能抠图'}
      </button>
      <DownloadResult url={resultUrl} filename="matting.gif" />
    </section>
  );
}
