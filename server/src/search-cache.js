import { embedText } from "./embeddings.js";
import { pool } from "./db.js";

const SIMILARITY_THRESHOLD = 0.71;

async function searchCache() {
  const query = "how can i expect my money back?";
  const namespace = "refund-support";
  try {
    console.log("searching semantic cache...");
    console.log("Query: ", query);
    const queryEmbedding = await embedText(query);
    console.log("Embedding generated: ", queryEmbedding.length);

    // search pSQL
    const result = await pool.query(
      `SELECT
            id,question,answer,1-(embedding<=>$1::vector) AS similarity
            from cache_entries
            where namespace = $2
            order by embedding <=> $1:: vector
            LIMIT 1`,
      [JSON.stringify(queryEmbedding), namespace],
    );
    // checking whether entries exist
    if (result.rows.length === 0) {
      console.log("Cache MISS: No cached questions found.");
      return;
    }
    const match = result.rows[0];
    const similarity = Number(match.similarity);
    console.log("Closest match: ", match.question);
    console.log("Similarity: ", similarity.toFixed(4));

    // check similarity threshold
    if (similarity >= SIMILARITY_THRESHOLD) {
      console.log("\n Cache HIT!");
      console.log("Cached answer: ", match.answer);
    } else {
      console.log("\nCache Miss!");
      console.log("Similarity below threshold.");
      console.log("A fresh LLM Response would be required.");
    }
  } catch (err) {
    console.log("Search failed: ", err.message);
  } finally {
    await pool.end();
  }
}
searchCache();
