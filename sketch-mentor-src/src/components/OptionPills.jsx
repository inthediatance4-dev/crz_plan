export default function OptionPills({ options, value, onChange, columns = 3 }) {
  return (
    <div className="pill-grid" style={{ '--pill-columns': columns }}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`pill-button${value === option.value ? ' is-active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
