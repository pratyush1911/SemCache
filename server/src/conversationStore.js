import { pool } from "./db.js";

let schemaPromise;

async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await pool.query(
        "CREATE TABLE IF NOT EXISTS semcache_user_conversations (" +
          "id BIGSERIAL PRIMARY KEY, " +
          "user_id TEXT NOT NULL, " +
          "title TEXT NOT NULL DEFAULT 'New conversation', " +
          "created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), " +
          "updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()" +
          ")",
      );
      await pool.query(
        "CREATE INDEX IF NOT EXISTS semcache_user_conversations_owner_updated_idx " +
          "ON semcache_user_conversations (user_id, updated_at DESC)",
      );
      await pool.query(
        "CREATE TABLE IF NOT EXISTS semcache_conversation_messages (" +
          "id BIGSERIAL PRIMARY KEY, " +
          "conversation_id BIGINT NOT NULL REFERENCES " +
          "semcache_user_conversations(id) ON DELETE CASCADE, " +
          "role TEXT NOT NULL CHECK (role IN ('user', 'assistant')), " +
          "content TEXT NOT NULL, " +
          "cache_hit BOOLEAN, " +
          "similarity DOUBLE PRECISION, " +
          "matched_question TEXT, " +
          "response_time_ms INTEGER, " +
          "llm_called BOOLEAN, " +
          "created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()" +
          ")",
      );
      await pool.query(
        "CREATE INDEX IF NOT EXISTS semcache_conversation_messages_order_idx " +
          "ON semcache_conversation_messages (conversation_id, created_at, id)",
      );
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }

  return schemaPromise;
}

function conversationRow(row) {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function messageRow(row) {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    cacheHit: row.cache_hit,
    similarity: row.similarity,
    matchedQuestion: row.matched_question,
    responseTime: row.response_time_ms,
    llmCalled: row.llm_called,
    createdAt: row.created_at,
  };
}

export async function listConversations(userId) {
  await ensureSchema();
  const result = await pool.query(
    "SELECT id::text AS id, title, created_at, updated_at " +
      "FROM semcache_user_conversations " +
      "WHERE user_id = $1 " +
      "ORDER BY updated_at DESC, id DESC",
    [userId],
  );

  return result.rows.map(conversationRow);
}

export async function createConversation(userId) {
  await ensureSchema();
  const result = await pool.query(
    "INSERT INTO semcache_user_conversations (user_id) VALUES ($1) " +
      "RETURNING id::text AS id, title, created_at, updated_at",
    [userId],
  );

  return conversationRow(result.rows[0]);
}

export async function getConversationMessages(userId, conversationId) {
  await ensureSchema();
  const owner = await pool.query(
    "SELECT 1 FROM semcache_user_conversations WHERE id = $1 AND user_id = $2",
    [conversationId, userId],
  );
  if (owner.rowCount === 0) return null;

  const result = await pool.query(
    "SELECT m.id::text AS id, m.role, m.content, m.cache_hit, m.similarity, " +
      "m.matched_question, m.response_time_ms, m.llm_called, m.created_at " +
      "FROM semcache_conversation_messages AS m " +
      "INNER JOIN semcache_user_conversations AS c " +
      "ON c.id = m.conversation_id " +
      "WHERE c.id = $1 AND c.user_id = $2 " +
      "ORDER BY m.created_at ASC, m.id ASC",
    [conversationId, userId],
  );

  return result.rows.map(messageRow);
}

export async function getConversationHistory(
  userId,
  conversationId,
  currentUserMessageId,
) {
  await ensureSchema();
  const currentMessage = await pool.query(
    "SELECT 1 FROM semcache_conversation_messages AS m " +
      "INNER JOIN semcache_user_conversations AS c " +
      "ON c.id = m.conversation_id " +
      "WHERE m.id = $1 AND m.conversation_id = $2 AND c.user_id = $3 " +
      "AND m.role = 'user'",
    [currentUserMessageId, conversationId, userId],
  );
  if (currentMessage.rowCount === 0) return null;

  const result = await pool.query(
    "SELECT m.role, m.content " +
      "FROM semcache_conversation_messages AS m " +
      "INNER JOIN semcache_user_conversations AS c " +
      "ON c.id = m.conversation_id " +
      "WHERE c.id = $1 AND c.user_id = $2 AND m.id < $3 " +
      "ORDER BY m.id DESC LIMIT 12",
    [conversationId, userId, currentUserMessageId],
  );

  return result.rows.reverse().map((message) => ({
    role: message.role,
    content: message.content.slice(-3000),
  }));
}

export async function appendConversationMessage(
  userId,
  conversationId,
  message,
) {
  await ensureSchema();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const title =
      message.role === "user"
        ? message.content.length > 34
          ? message.content.slice(0, 34) + "..."
          : message.content
        : null;

    const conversationResult = await client.query(
      "UPDATE semcache_user_conversations SET " +
        "title = CASE WHEN $3 = 'user' AND title = 'New conversation' " +
        "THEN $4 ELSE title END, updated_at = NOW() " +
        "WHERE id = $1 AND user_id = $2 RETURNING title",
      [conversationId, userId, message.role, title],
    );

    if (conversationResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const result = await client.query(
      "INSERT INTO semcache_conversation_messages (" +
        "conversation_id, role, content, cache_hit, similarity, " +
        "matched_question, response_time_ms, llm_called" +
        ") VALUES ($1, $2, $3, $4, $5, $6, $7, $8) " +
        "RETURNING id::text AS id, role, content, cache_hit, similarity, " +
        "matched_question, response_time_ms, llm_called, created_at",
      [
        conversationId,
        message.role,
        message.content,
        message.cacheHit ?? null,
        message.similarity ?? null,
        message.matchedQuestion ?? null,
        message.responseTime ?? null,
        message.llmCalled ?? null,
      ],
    );

    await client.query("COMMIT");
    return {
      message: messageRow(result.rows[0]),
      title: conversationResult.rows[0].title,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
