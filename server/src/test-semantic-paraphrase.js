import { embedText } from "./embeddings.js";
import { selectCacheCandidate } from "./cacheSelector.js";
import { DEFAULT_SIMILARITY_THRESHOLD } from "./similarityThreshold.js";

function cosineSimilarity(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

const cachedPrompt =
  "Break down the process of plants making food using sunlight so a kid can understand it.";
const paraphrase =
  "Can you explain how photosynthesis works in simple terms for a middle schooler?";
const unrelatedPrompt = "How do I reset my password?";

const [cachedEmbedding, paraphraseEmbedding, unrelatedEmbedding] =
  await Promise.all([
    embedText(cachedPrompt),
    embedText(paraphrase),
    embedText(unrelatedPrompt),
  ]);

const paraphraseSimilarity = cosineSimilarity(cachedEmbedding, paraphraseEmbedding);
const unrelatedSimilarity = cosineSimilarity(cachedEmbedding, unrelatedEmbedding);

const matched = selectCacheCandidate(
  [{ id: 1, question: cachedPrompt, answer: "cached answer", similarity: paraphraseSimilarity }],
  DEFAULT_SIMILARITY_THRESHOLD
);

if (!matched) {
  throw new Error(
    "Expected the photosynthesis paraphrase to produce a semantic cache hit. Similarity: " +
      paraphraseSimilarity.toFixed(4)
  );
}

if (unrelatedSimilarity >= DEFAULT_SIMILARITY_THRESHOLD) {
  throw new Error(
    "An unrelated password prompt exceeded the semantic threshold. Similarity: " +
      unrelatedSimilarity.toFixed(4)
  );
}

console.log(
  JSON.stringify(
    {
      threshold: DEFAULT_SIMILARITY_THRESHOLD,
      paraphraseSimilarity,
      unrelatedSimilarity,
      cacheHit: Boolean(matched),
    },
    null,
    2
  )
);
