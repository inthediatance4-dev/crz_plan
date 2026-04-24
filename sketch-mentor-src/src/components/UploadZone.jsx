export default function UploadZone({
  label,
  hint,
  multiple = false,
  onSelect,
  accept = 'image/*',
  preview,
  previews
}) {
  const inputId = `${label}-input`;
  const actionText = multiple ? '点击添加一组' : '点击选择作品';
  const supportText = multiple ? '建议 2 到 5 张' : '支持 PNG / JPG / WEBP';

  function handleChange(event) {
    const files = Array.from(event.target.files || []);
    onSelect(multiple ? files : files[0] || null);
  }

  return (
    <div className="upload-stack">
      <label className="upload-zone" htmlFor={inputId}>
        <span className="upload-zone__meta">
          <span className="upload-zone__title">{label}</span>
          <span className="upload-zone__hint">{hint}</span>
        </span>
        <span className="upload-zone__action" aria-hidden="true">
          <span className="upload-zone__action-label">{actionText}</span>
          <span className="upload-zone__action-meta">{supportText}</span>
        </span>
      </label>
      <input id={inputId} type="file" accept={accept} multiple={multiple} onChange={handleChange} />

      {preview ? <img className="preview-image" src={preview} alt={label} /> : null}

      {previews?.length ? (
        <div className="thumb-grid">
          {previews.map((item) => (
            <img key={item.id} className="thumb-image" src={item.src} alt={item.name} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
