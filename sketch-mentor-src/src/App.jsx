import { useMemo, useState } from 'react';
import { VIBE_SHOWCASE_URL } from './config/links.js';
import CritiqueTab from './tabs/CritiqueTab.jsx';
import GuideTab from './tabs/GuideTab.jsx';
import HomeTab from './tabs/HomeTab.jsx';
import MoodTab from './tabs/MoodTab.jsx';
import PersonalityTab from './tabs/PersonalityTab.jsx';

const pages = [
  { id: 'home', label: 'I · 首页' },
  { id: 'critique', label: 'II · 毒舌点评' },
  { id: 'mood', label: 'III · 今日创作题' },
  { id: 'guide', label: 'IV · 人格肖像' },
  { id: 'personality', label: 'V · 绘画人格' }
];

const pagePanels = {
  home: HomeTab,
  critique: CritiqueTab,
  mood: MoodTab,
  guide: GuideTab,
  personality: PersonalityTab
};

function openShowcase() {
  if (!VIBE_SHOWCASE_URL) {
    window.alert('Vibe 展示页链接尚未配置。');
    return;
  }
  window.open(VIBE_SHOWCASE_URL, '_blank', 'noopener,noreferrer');
}

export default function App() {
  const [page, setPage] = useState('home');
  const ActivePanel = useMemo(() => pagePanels[page] ?? HomeTab, [page]);

  return (
    <div className="atelier-app">
      <header className="site-nav">
        <div className="logo">
          Atelier <span className="logo-tag">AI</span>
        </div>
        <button className="nav-cta" type="button" onClick={() => setPage('critique')}>
          开始创作 →
        </button>
      </header>

      <div className="tabs">
        {pages.map((item) => (
          <button
            key={item.id}
            className={`tab${page === item.id ? ' on' : ''}`}
            onClick={() => setPage(item.id)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      <main className="page on">
        <ActivePanel onOpenPage={setPage} onOpenShowcase={openShowcase} />
      </main>
    </div>
  );
}
