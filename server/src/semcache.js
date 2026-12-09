import { embedText } from "./embeddings.js";
import { generateAnswer } from "./llm.js";
import {
  isReusableCacheAnswer,
  selectCacheCandidate,
} from "./cacheSelector.js";
import { getSimilarityThreshold } from "./similarityThreshold.js";
import { isContextDependentQuestion } from "./contextualQuestion.js";
import { pool } from "./db.js";

const inFlightRequests = new Map();

function normalizedRequest(question) {
  return question
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ");
}

async function recordCacheLog(namespace, cacheHit, similarity, responseTime) {
  await pool.query(
    "INSERT INTO cache_logs " +
      "(namespace, cache_hit, similarity, response_time_ms) " +
      "VALUES ($1, $2, $3, $4)",
    [namespace, cacheHit, similarity, responseTime],
  );
}

export async function askSemCache(
  question,
  namespace,
  conversationHistory = [],
) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question cannot be empty.");
  }

  if (typeof namespace !== "string" || !namespace.trim()) {
    throw new Error("Namespace cannot be empty.");
  }

  const cleanQuestion = question.trim();
  const cleanNamespace = namespace.trim();
  const history = Array.isArray(conversationHistory) ? conversationHistory : [];
  const contextDependent = isContextDependentQuestion(cleanQuestion, history);
  const requestKey = JSON.stringify([
    cleanNamespace,
    normalizedRequest(cleanQuestion),
    contextDependent ? history : [],
  ]);

  if (inFlightRequests.has(requestKey)) {
    console.log("Duplicate request detected. Sharing existing operation.");
    return inFlightRequests.get(requestKey);
  }

  const requestPromise = processQuestion(
    cleanQuestion,
    cleanNamespace,
    history,
    contextDependent,
  );
  inFlightRequests.set(requestKey, requestPromise);

  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(requestKey);
  }
}

async function processQuestion(
  question,
  namespace,
  conversationHistory,
  contextDependent,
) {
  const startTime = Date.now();

  if (contextDependent) {
    console.log("Context-dependent follow-up; skipping semantic cache lookup.");
    const answer = await generateAnswer(question, conversationHistory);
    const responseTime = Date.now() - startTime;

    await recordCacheLog(namespace, false, null, responseTime);

    return {
      answer,
      cacheHit: false,
      similarity: null,
      matchedQuestion: null,
      llmCalled: true,
      responseTime,
    };
  }

  const embedding = await embedText(question);
  const result = await pool.query(
    "SELECT id, question, answer, " +
      "1 - (embedding <=> $1::vector) AS similarity " +
      "FROM cache_entries " +
      "WHERE namespace = $2 AND (expires_at IS NULL OR expires_at > NOW()) " +
      "ORDER BY embedding <=> $1::vector " +
      "LIMIT 3",
    [JSON.stringify(embedding), namespace],
  );

  console.log("\nTop cache candidates:");
  result.rows.forEach((candidate, index) => {
    console.log({
      rank: index + 1,
      question: candidate.question,
      similarity: Number(candidate.similarity).toFixed(4),
    });
  });

  const match = selectCacheCandidate(
    result.rows,
    getSimilarityThreshold(),
    question,
  );

  if (match) {
    const responseTime = Date.now() - startTime;
    console.log("CACHE HIT:", match.question);

    await recordCacheLog(
      namespace,
      true,
      Number(match.similarity),
      responseTime,
    );

    return {
      answer: match.answer,
      cacheHit: true,
      similarity: Number(match.similarity),
      matchedQuestion: match.question,
      llmCalled: false,
      responseTime,
    };
  }

  console.log("CACHE MISS: Generating a fresh answer.");

  // Standalone questions should not inherit unrelated chat context. This keeps
  // their saved answers reusable across conversations and paraphrases.
  const answer = await generateAnswer(question, []);
  const responseTime = Date.now() - startTime;

  if (isReusableCacheAnswer(answer)) {
    await pool.query(
      "INSERT INTO cache_entries " +
        "(namespace, question, answer, embedding, embedding_model) " +
        "VALUES ($1, $2, $3, $4::vector, $5)",
      [
        namespace,
        question,
        answer,
        JSON.stringify(embedding),
        "Xenova/all-MiniLM-L6-v2",
      ],
    );
    console.log("Independent question stored in semantic cache.");
  } else {
    console.log("Answer requests clarification; it will not be cached.");
  }
  await recordCacheLog(namespace, false, null, responseTime);

  return {
    answer,
    cacheHit: false,
    similarity: null,
    matchedQuestion: null,
    llmCalled: true,
    responseTime,
  };
}
