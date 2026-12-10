import express from "express";
import { z } from "zod";

import { askSemCache } from "./semcache.js";
import { getAnalytics, getAnalyticsTrend } from "./analytics.js";

import {
  getNamespaces,
  createNamespace,
  getCacheEntries,
  deleteCacheEntry,
  deleteNamespace,
} from "./cacheAdmin.js";

import { pool } from "./db.js";
import { requireFirebaseUser } from "./firebaseAuth.js";
import {
  appendConversationMessage,
  createConversation as createStoredConversation,
  getConversationHistory,
  getConversationMessages,
  listConversations,
} from "./conversationStore.js";

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: allow the deployed frontend and local Vite development servers.
// Set CLIENT_URL on Render to your exact Vercel origin (no trailing slash).
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  // CORS preflight requests must be answered before Firebase authentication.
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
});

// Middleware
app.use(express.json({ limit: "1mb" }));

// Every API endpoint requires a valid Firebase ID token.
// The health endpoint is outside /api and remains public for Render.
app.use("/api", requireFirebaseUser);

// Validation schemas
const historySchema = z
  .array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().min(1).max(3000),
    }),
  )
  .max(12);

const querySchema = z.object({
  question: z.string().trim().min(1).max(2000),
  namespace: z.string().trim().min(1).max(100),
  conversationId: z.string().regex(/^[1-9]\d*$/).optional(),
  currentUserMessageId: z.string().regex(/^[1-9]\d*$/).optional(),
  conversationHistory: historySchema.optional(),
  conversationalHistory: historySchema.optional(),
}).transform((data) => ({
  question: data.question,
  namespace: data.namespace,
  conversationId: data.conversationId,
  currentUserMessageId: data.currentUserMessageId,
  conversationHistory:
    data.conversationHistory ?? data.conversationalHistory ?? [],
}));

const conversationMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(50000),
  cacheHit: z.boolean().nullable().optional(),
  similarity: z.number().finite().min(0).max(1).nullable().optional(),
  matchedQuestion: z.string().max(2000).nullable().optional(),
  responseTime: z.number().int().nonnegative().nullable().optional(),
  llmCalled: z.boolean().nullable().optional(),
});

const namespaceSchema = z.object({
  namespace: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9_-]{2,50}$/,
      "Namespace must be 2-50 characters and contain only letters, numbers, hyphens or underscores.",
    ),
});

// 1. Ask SemCache
app.post("/api/cache/query", async (req, res, next) => {
  try {
    const validation = querySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: validation.error.issues,
      });
    }

    const {
      question,
      namespace,
      conversationId,
      currentUserMessageId,
      conversationHistory: suppliedHistory,
    } = validation.data;

    if (Boolean(conversationId) !== Boolean(currentUserMessageId)) {
      return res.status(400).json({
        error: "Conversation and current message IDs must be provided together.",
      });
    }

    let conversationHistory = suppliedHistory;
    if (conversationId && currentUserMessageId) {
      const parsedConversationId = parseConversationId(conversationId);
      const parsedMessageId = parseConversationId(currentUserMessageId);
      if (parsedConversationId == null || parsedMessageId == null) {
        return res.status(400).json({ error: "Invalid conversation message IDs." });
      }

      conversationHistory = await getConversationHistory(
        req.firebaseUser.uid,
        parsedConversationId,
        parsedMessageId,
      );
      if (conversationHistory === null) {
        return res.status(404).json({ error: "Conversation message not found." });
      }
    }

    const result = await askSemCache(
      question,
      namespace,
      conversationHistory,
    );

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

function parseConversationId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

// Account-owned conversation history. The user ID comes only from a verified
// Firebase token; clients cannot choose another account's UID.
app.get("/api/conversations", async (req, res, next) => {
  try {
    const conversations = await listConversations(req.firebaseUser.uid);
    return res.status(200).json({ conversations });
  } catch (err) {
    next(err);
  }
});

app.post("/api/conversations", async (req, res, next) => {
  try {
    const conversation = await createStoredConversation(req.firebaseUser.uid);
    return res.status(201).json({ conversation });
  } catch (err) {
    next(err);
  }
});

app.get(
  "/api/conversations/:id/messages",
  async (req, res, next) => {
    try {
      const conversationId = parseConversationId(req.params.id);
      if (conversationId == null) {
        return res.status(400).json({ error: "Invalid conversation ID." });
      }

      const messages = await getConversationMessages(
        req.firebaseUser.uid,
        conversationId,
      );

      if (messages === null) {
        return res.status(404).json({ error: "Conversation not found." });
      }

      return res.status(200).json({ messages });
    } catch (err) {
      next(err);
    }
  },
);

app.post(
  "/api/conversations/:id/messages",
  async (req, res, next) => {
    try {
      const conversationId = parseConversationId(req.params.id);
      if (conversationId == null) {
        return res.status(400).json({ error: "Invalid conversation ID." });
      }

      const validation = conversationMessageSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Invalid conversation message.",
          details: validation.error.issues,
        });
      }

      const saved = await appendConversationMessage(
        req.firebaseUser.uid,
        conversationId,
        validation.data,
      );
      if (!saved) {
        return res.status(404).json({ error: "Conversation not found." });
      }

      return res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  },
);

// 2. Health check
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    return res.status(200).json({
      status: "Healthy",
      service: "SemCache API",
      database: "Connected",
    });
  } catch (err) {
    console.error("Health check failed:", err.message);

    return res.status(503).json({
      status: "Unhealthy",
      service: "SemCache API",
      database: "Disconnected",
    });
  }
});

// 3. Analytics
app.get("/api/analytics/:namespace", async (req, res, next) => {
  try {
    const { namespace } = req.params;

    const analytics = await getAnalytics(namespace);

    return res.status(200).json({
      namespace,
      analytics,
    });
  } catch (err) {
    next(err);
  }
});

// 4. Analytics trend
app.get("/api/analytics/:namespace/trend", async (req, res, next) => {
  try {
    const { namespace } = req.params;

    const trend = await getAnalyticsTrend(namespace);

    return res.status(200).json({
      trend,
    });
  } catch (err) {
    next(err);
  }
});

// 5. Get cache entries
app.get("/api/cache/:namespace", async (req, res, next) => {
  try {
    const { namespace } = req.params;

    const entries = await getCacheEntries(namespace);

    return res.status(200).json({
      entries,
    });
  } catch (err) {
    next(err);
  }
});

// 6. Delete cache entry
app.delete("/api/cache/:namespace/:id", async (req, res, next) => {
  try {
    const { namespace, id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        error: "Invalid cache entry ID",
      });
    }

    const deleted = await deleteCacheEntry(id, namespace);

    if (!deleted) {
      return res.status(404).json({
        error: "Cache entry not found",
      });
    }

    return res.status(200).json({
      message: "Cache entry deleted successfully",
    });
  } catch (err) {
    next(err);
  }
});

// 7. Get namespaces
app.get("/api/namespaces", async (req, res, next) => {
  try {
    const namespaces = await getNamespaces();

    return res.status(200).json({
      namespaces: namespaces.map((item) => item.name),
    });
  } catch (err) {
    next(err);
  }
});

// 8. Create namespace
app.post("/api/namespaces", async (req, res, next) => {
  try {
    const validation = namespaceSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: "Invalid namespace",
        details: validation.error.issues,
      });
    }

    const { namespace } = validation.data;

    const created = await createNamespace(namespace);

    return res.status(201).json({
      message: "Namespace created successfully",
      namespace: created,
    });
  } catch (err) {
    next(err);
  }
});

// Delete a namespace
app.delete("/api/namespaces/:namespace", async (req, res, next) => {
  try {
    const { namespace } = req.params;

    const deleted = await deleteNamespace(namespace);

    if (!deleted) {
      return res.status(404).json({
        error: "Namespace not found",
      });
    }

    res.status(200).json({
      message: `Namespace '${namespace}' deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
});

// 9. Global error handling middleware
app.use((err, req, res, next) => {
  console.error("API Error:", err);

  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON request body",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request body too large",
    });
  }

  if (err.code === "23505") {
    return res.status(409).json({
      error: "This namespace already exists",
    });
  }

  return res.status(500).json({
    error: "Internal server error",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`SemCache API running on http://localhost:${PORT}`);
});
