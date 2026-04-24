export function ResultCards({ items }) {
  return (
    <div className="result-grid">
      {items.map((item) => (
        <article key={item.label} className="result-card">
          <p className="result-card__label">{item.label}</p>
          <p className="result-card__text">{item.value}</p>
        </article>
      ))}
    </div>
  );
}

export function QuoteBlock({ title, text }) {
  return (
    <section className="quote-block">
      <p className="quote-block__label">{title}</p>
      <blockquote>{text}</blockquote>
    </section>
  );
}
