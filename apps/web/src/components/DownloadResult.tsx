interface DownloadResultProps {
  url: string | null;
  filename: string;
}

export function DownloadResult({ url, filename }: DownloadResultProps) {
  if (!url) return null;

  return (
    <div className="result">
      <img src={url} alt="生成结果预览" />
      <a className="button" href={url} download={filename}>
        下载 GIF
      </a>
    </div>
  );
}
