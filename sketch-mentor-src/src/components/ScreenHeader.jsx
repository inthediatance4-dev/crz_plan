export function ScreenHeader({ eyebrow = 'Current Screen', title, description }) {
  return (
    <header className="screen-header">
      <p className="screen-header__eyebrow">{eyebrow}</p>
      <div className="screen-header__body">
        <h1 className="screen-header__title">{title}</h1>
        {description ? <p className="screen-header__description">{description}</p> : null}
      </div>
    </header>
  );
}
