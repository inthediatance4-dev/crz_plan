const fallbackLocalShowcase = '../index.html';

export const VIBE_SHOWCASE_URL =
  import.meta.env.VITE_VIBE_SHOWCASE_URL?.trim() || fallbackLocalShowcase;
