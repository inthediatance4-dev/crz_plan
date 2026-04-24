export default function LoadingDots({ label = 'AI 正在观察你的画面...' }) {
  return (
    <div className="loading-row" role="status" aria-live="polite">
      <div className="loading-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span>{label}</span>
    </div>
  );
}
