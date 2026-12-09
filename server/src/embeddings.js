import { pipeline } from "@huggingface/transformers";

let extractorPromise;

async function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = pipeline(
      "feature-extraction",  // converts texts into numerical embeddings
      "Xenova/all-MiniLM-L6-v2",
    );
  }
  return extractorPromise;
}

export async function embedText(text) {
  if (!text || !text.trim()) {
    throw new Error("Text cannot be empty");
  }
  const extractor = await getExtractor(); 

  const output = await extractor(text, {
    pooling: "mean",
    normalize: true,
  });
  const rows = output.tolist();
  const embedding = rows[0];

  if (embedding.length !== 384) {
    throw new Error(`Expected 384 dimensions, received ${embedding.length}`);
  }
  return embedding;
}
