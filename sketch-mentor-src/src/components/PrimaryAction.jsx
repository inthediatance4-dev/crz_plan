export default function PrimaryAction({
  children,
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const classes = ['primary-action', className].filter(Boolean).join(' ');

  return (
    <button className={classes} type={type} disabled={disabled} {...props}>
      <span className="primary-action__label">{children}</span>
    </button>
  );
}
