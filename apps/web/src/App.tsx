import { useState } from 'react';
import { ImageGifPanel } from './components/ImageGifPanel';
import { MattingPanel } from './components/MattingPanel';
import { VideoGifPanel } from './components/VideoGifPanel';

type Tab = 'images' | 'video' | 'matting';

export function App() {
  const [tab, setTab] = useState<Tab>('images');

  return (
    <main className="app-shell">
      <header>
        <div>
          <p className="eyebrow">本地 B/S GIF 工具</p>
          <h1>ToGIF</h1>
        </div>
        <p>多图合成、视频转 GIF、GIF 主体智能抠图。</p>
      </header>

      <nav className="tabs" aria-label="功能选择">
        <button type="button" className={tab === 'images' ? 'active' : ''} onClick={() => setTab('images')}>
          多图生成 GIF
        </button>
        <button type="button" className={tab === 'video' ? 'active' : ''} onClick={() => setTab('video')}>
          视频生成 GIF
        </button>
        <button type="button" className={tab === 'matting' ? 'active' : ''} onClick={() => setTab('matting')}>
          GIF 智能抠图
        </button>
      </nav>

      {tab === 'images' && <ImageGifPanel />}
      {tab === 'video' && <VideoGifPanel />}
      {tab === 'matting' && <MattingPanel />}
    </main>
  );
}
