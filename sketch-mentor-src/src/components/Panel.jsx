export default function Panel({ title, description, children }) {
  return (
    <section className="panel">
      <div className="panel__header">
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
