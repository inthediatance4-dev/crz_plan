import { fileToBase64 } from '../api/bailian.js';

export async function prepareImageAsset(file) {
  if (!file) {
    return null;
  }

  return {
    file,
    base64: await fileToBase64(file),
    mimeType: file.type || 'image/png',
    previewUrl: URL.createObjectURL(file)
  };
}

export async function prepareImageAssets(files) {
  const limited = files.slice(0, 5);
  const assets = await Promise.all(
    limited.map(async (file) => ({
      id: `${file.name}-${file.lastModified}`,
      name: file.name,
      previewUrl: URL.createObjectURL(file),
      base64: await fileToBase64(file),
      mimeType: file.type || 'image/png'
    }))
  );

  return assets;
}
