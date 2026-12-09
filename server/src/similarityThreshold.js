export const DEFAULT_SIMILARITY_THRESHOLD = 0.65;

export function getSimilarityThreshold() {
  const configured = Number(process.env.SEMCACHE_SIMILARITY_THRESHOLD);

  if (
    Number.isFinite(configured) &&
    configured > 0 &&
    configured <= 1
  ) {
    return configured;
  }

  return DEFAULT_SIMILARITY_THRESHOLD;
}
