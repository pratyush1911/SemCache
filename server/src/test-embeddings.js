import { embedText } from "./embeddings.js";

function cosineSimilarity(a, b) {
  if (a.length !== b.length) {
    throw new error("Embedding dimensions do not match");
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot = dot + a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const q1 = "When will i get my money?";
const q2 = "When will i get my refund?";
const q3 = "How do i request a refund?";

const [e1, e2, e3] = await Promise.all([
  embedText(q1),
  embedText(q2),
  embedText(q3),
]);

console.log("Embedding dimensions: ", e1.length);
console.log("Q1 vs Q2: ", cosineSimilarity(e1, e2).toFixed(4));

console.log("Q1 vs Q3: ", cosineSimilarity(e1, e3).toFixed(4));
