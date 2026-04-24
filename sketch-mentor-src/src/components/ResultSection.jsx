export default function ResultSection({ title, description, children, className = '' }) {
  const classes = ['result-section', 'screen-card', className].filter(Boolean).join(' ');

  return (
    <section className={classes}>
      {title || description ? (
        <header className="result-section__header">
          {title ? <h3 className="result-section__title">{title}</h3> : null}
          {description ? <p className="result-section__description">{description}</p> : null}
        </header>
      ) : null}
      <div className="result-section__content">{children}</div>
    </section>
  );
}
