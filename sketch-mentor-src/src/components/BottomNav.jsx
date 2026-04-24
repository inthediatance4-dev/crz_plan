const NAV_ITEMS = [
  { id: 'critique', label: 'Critique', hint: '点评' },
  { id: 'mood', label: 'Mood', hint: '题目' },
  { id: 'guide', label: 'Guide', hint: '攻略' },
  { id: 'personality', label: 'Persona', hint: '人格' }
];

export function BottomNav({ activeTab, items = NAV_ITEMS, onSelect }) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`bottom-nav__item${activeTab === item.id ? ' is-active' : ''}`}
          onClick={() => onSelect?.(item.id)}
        >
          <span className="bottom-nav__label">{item.label}</span>
          <small className="bottom-nav__hint">{item.hint}</small>
        </button>
      ))}
    </nav>
  );
}

export { NAV_ITEMS };
