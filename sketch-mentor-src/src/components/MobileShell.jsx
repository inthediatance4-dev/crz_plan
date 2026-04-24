import { BottomNav } from './BottomNav.jsx';
import { ScreenHeader } from './ScreenHeader.jsx';

export function MobileShell({
  title = 'Sketch Mentor',
  eyebrow = 'Mobile Atelier',
  activeScreen,
  screens,
  onSelectScreen,
  children
}) {
  return (
    <div className="mobile-shell">
      <header className="mobile-shell__header">
        <p className="mobile-shell__eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </header>
      <main className="mobile-shell__content">
        <ScreenHeader
          eyebrow={activeScreen?.label}
          title={activeScreen?.title}
          description={activeScreen?.description}
        />
        {children}
      </main>
      <BottomNav
        activeTab={activeScreen?.id}
        items={screens}
        onSelect={onSelectScreen}
      />
    </div>
  );
}
