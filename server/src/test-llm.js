import { generateAnswer } from "./llm.js";

const question = "Explain semantic caching in simple words.";
console.log("Starting Gemini integration test...");

try {
  const answer = await generateAnswer(question);
  console.log("Gemini response:\n", answer);
} catch (err) {
  console.error("Gemini integration test failed:", err.message);
  process.exitCode = 1;
}
