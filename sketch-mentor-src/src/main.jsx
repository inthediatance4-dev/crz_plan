import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return entities[char] || char;
  });
}

function renderBootError(error) {
  const root = document.getElementById('root') || document.body;
  const message =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error || 'Unknown boot error');

  document.body.style.margin = '0';
  document.body.style.fontFamily = '"DM Sans", "Segoe UI", sans-serif';
  document.body.style.background = '#f5f0e8';
  document.body.style.color = '#1a1408';

  root.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
      <section style="max-width:720px;width:100%;background:#fff;border:1px solid #ede8dc;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(26,20,8,.08);">
        <p style="margin:0 0 10px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#9b7c52;">Sketch Mentor</p>
        <h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;">页面加载失败</h1>
        <p style="margin:0 0 16px;line-height:1.7;color:#6b5a42;">应用启动时遇到了错误。刷新后如果仍然出现，请把下面这段报错发给我，我会继续顺着修。</p>
        <pre style="margin:0;padding:16px;border-radius:12px;background:#fbf6ec;color:#8e2f1f;overflow:auto;white-space:pre-wrap;word-break:break-word;">${escapeHtml(message)}</pre>
      </section>
    </div>
  `;
}

window.addEventListener('error', (event) => {
  renderBootError(event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  renderBootError(event.reason);
});

try {
  const root = document.getElementById('root');
  if (!root) {
    throw new Error('Missing #root mount node.');
  }

  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (error) {
  renderBootError(error);
}
