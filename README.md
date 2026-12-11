
# SemCache

**Semantic caching infrastructure for LLM applications.**

SemCache helps reduce repeated LLM requests by recognizing when a new question is semantically similar to one that has already been answered. Instead of calling a language model again, it can return the stored answer from a PostgreSQL vector cache.

**Live demo:** [sem-cache-ten.vercel.app](https://sem-cache-ten.vercel.app)  
**Repository:** [github.com/pratyush1911/SemCache](https://github.com/pratyush1911/SemCache)

---

## The problem

Traditional caches usually depend on exact string matches. That is not very useful for natural-language applications because people can ask the same question in many different ways.

For example:

- `What is BFS?`
- `Explain breadth-first search.`

These prompts are worded differently, but they ask for the same information. SemCache converts prompts into vector embeddings, compares their semantic similarity, and reuses a suitable cached answer when the similarity score passes the configured threshold.

## How it works

```mermaid
flowchart TD
    A[User prompt] --> B[React client]
    B --> C[Express API]
    C --> D{Context-dependent follow-up?}
    D -- Yes --> H[Generate answer with conversation history]
    D -- No --> E[Generate 384-dimensional embedding]
    E --> F[Search PostgreSQL with pgvector]
    F --> G{Suitable match above threshold?}
    G -- Yes --> I[Return cached answer]
    G -- No --> H
    H --> N{Gemini succeeds?}
    N -- Yes --> K[Use Gemini answer]
    N -- No --> J[Generate with Groq fallback]
    J --> K
    K --> L[Store reusable answer and log request]
    I --> M[Update dashboard analytics]
    L --> M
```

1. The client sends a question and namespace to the Express API.
2. For a standalone question, SemCache generates an embedding with `Xenova/all-MiniLM-L6-v2`.
3. PostgreSQL with `pgvector` retrieves the nearest cached candidates in that namespace.
4. SemCache checks the candidate similarity against the configured threshold and checks that the request intent is compatible.
5. On a cache hit, the stored answer is returned without calling an LLM.
6. On a cache miss, SemCache generates a fresh answer using Gemini. If Gemini fails, Groq is used as the fallback provider.
7. Reusable answers and request analytics are saved to PostgreSQL.

Context-dependent follow-up questions use the saved conversation context to generate an appropriate response rather than looking up an unrelated standalone cache entry.

## Features

- **Semantic cache matching** using normalized 384-dimensional embeddings and cosine similarity.
- **Namespace-based cache organization** so entries can be grouped by use case.
- **Candidate selection** that checks similarity and basic request-intent compatibility before reusing an answer.
- **Configurable similarity threshold**, with a default of `0.65`.
- **LLM fallback** with Gemini as the primary provider and Groq as the secondary provider.
- **Duplicate-request protection** to share an in-progress operation for equivalent simultaneous requests.
- **Conversation context** for follow-up questions.
- **Persistent conversation history** associated with the authenticated Firebase account.
- **Firebase Authentication** with email and Google sign-in, with Firebase ID-token verification on the API.
- **Analytics dashboard** showing requests, cache hits, cache misses, hit rate, average response time, and recent request trends.
- **Cache administration** to inspect and delete entries and manage namespaces.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4 |
| UI and visualization | GSAP, Recharts, Lucide React |
| HTTP client | Axios |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL (Neon) with `pgvector` |
| Embeddings | Hugging Face Transformers.js — `Xenova/all-MiniLM-L6-v2` |
| Primary LLM | Google Gemini (`gemini-3.5-flash-lite`) |
| Fallback LLM | Groq (`openai/gpt-oss-20b`) |
| Authentication | Firebase Authentication; backend token verification with `jose` |
| Validation | Zod |
| Deployment | Vercel (frontend) and a separately hosted Node.js API |

## Project structure

```text
SemCache/
├── client/                 # React + Vite frontend
│   ├── public/
│   └── src/
└── server/                 # Express API and semantic-cache logic
    ├── src/
    │   ├── analytics.js
    │   ├── cacheAdmin.js
    │   ├── cacheSelector.js
    │   ├── contextualQuestion.js
    │   ├── conversationStore.js
    │   ├── db.js
    │   ├── embeddings.js
    │   ├── firebaseAuth.js
    │   ├── llm.js
    │   ├── semcache.js
    │   └── server.js
    └── package.json
```

## Run locally

### Prerequisites

- Node.js (a current LTS release is recommended)
- npm
- A PostgreSQL database with the `pgvector` extension enabled
- A Firebase project with Email/Password and Google sign-in enabled
- Gemini and Groq API keys

### 1. Clone the repository

```bash
git clone https://github.com/pratyush1911/SemCache.git
cd SemCache
```

### 2. Prepare the database

Create a PostgreSQL database. For Neon, create a project and copy its connection string. Enable `pgvector` and create the cache tables:

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS namespaces (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cache_entries (
    id BIGSERIAL PRIMARY KEY,
    namespace TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    embedding VECTOR(384) NOT NULL,
    embedding_model TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS cache_logs (
    id BIGSERIAL PRIMARY KEY,
    namespace TEXT NOT NULL,
    cache_hit BOOLEAN NOT NULL,
    similarity DOUBLE PRECISION,
    response_time_ms INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cache_entries_namespace_idx
    ON cache_entries (namespace);
```

The conversation tables are created automatically by the backend when conversation storage is first used.

### 3. Configure the backend

Open a terminal in the `server` directory and install the dependencies:

```bash
cd server
npm install
```

Create `server/.env`:

```env
# Server
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# PostgreSQL / Neon
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require

# LLM providers
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key

# Firebase project used to verify client ID tokens
FIREBASE_PROJECT_ID=semcache-web

# Optional: valid range is greater than 0 and at most 1
SEMCACHE_SIMILARITY_THRESHOLD=0.65
```

`DATABASE_URL` can be replaced with the individual `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` variables when using a local PostgreSQL instance. The backend uses `DATABASE_URL` when it is provided.

Start the API:

```bash
npm start
```

The API listens on `http://localhost:3000` by default. Check its database connection with:

```text
http://localhost:3000/health
```

### 4. Configure and start the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Vite starts the frontend at `http://localhost:5173`. During local development, the Vite configuration proxies `/api` and `/health` requests to the backend at `http://localhost:3000`.

The Firebase client configuration is in `client/src/firebase.js`. Use your own Firebase project configuration when setting up a separate instance of SemCache.

## API overview

All `/api` routes require a valid Firebase ID token in the request header:

```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

The `/health` endpoint is public and is intended for service health checks.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Check API and database health |
| `POST` | `/api/cache/query` | Submit a question to SemCache |
| `GET` | `/api/cache/:namespace` | List cached entries in a namespace |
| `DELETE` | `/api/cache/:namespace/:id` | Delete a cache entry |
| `GET` | `/api/namespaces` | List namespaces |
| `POST` | `/api/namespaces` | Create a namespace |
| `DELETE` | `/api/namespaces/:namespace` | Delete a namespace and its cache data |
| `GET` | `/api/analytics/:namespace` | Get cache analytics |
| `GET` | `/api/analytics/:namespace/trend` | Get hourly request activity for the last 24 hours |
| `GET` | `/api/conversations` | List the signed-in user's conversations |
| `POST` | `/api/conversations` | Create a conversation |
| `GET` | `/api/conversations/:id/messages` | Retrieve a conversation's messages |
| `POST` | `/api/conversations/:id/messages` | Save a conversation message |

### Example cache request

```http
POST /api/cache/query
Content-Type: application/json
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

```json
{
  "question": "Explain breadth-first search",
  "namespace": "general"
}
```

A successful response includes the generated or cached `answer`, `cacheHit`, `similarity`, `matchedQuestion`, `llmCalled`, and `responseTime` fields.

## Configuration

| Variable | Purpose | Default / requirement |
|---|---|---|
| `PORT` | Backend listening port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | Required unless individual `DB_*` values are supplied |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Alternative PostgreSQL connection settings | Used when `DATABASE_URL` is not set |
| `GEMINI_API_KEY` | Gemini API key | Required |
| `GROQ_API_KEY` | Groq API key | Required |
| `FIREBASE_PROJECT_ID` | Firebase project ID used for token verification | `semcache-web` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS; multiple origins can be comma-separated | Set for your deployed frontend |
| `SEMCACHE_SIMILARITY_THRESHOLD` | Minimum similarity score for a cache match | `0.65` |

## Scripts

### Client

```bash
npm run dev       # Start Vite development server
npm run build     # Build the production frontend
npm run preview   # Preview the production build
npm run lint      # Run ESLint
npm test          # Run semantic paraphrase checks
```

### Server

```bash
npm start         # Start the Express API
```

## Deployment notes

- Deploy the `client` directory as the Vercel frontend.
- Deploy the `server` directory as a Node.js service and set its environment variables in the hosting provider.
- Set `DATABASE_URL` to the production PostgreSQL/Neon connection string.
- Set `CLIENT_URL` to the exact deployed frontend origin, without a trailing slash. Multiple origins can be comma-separated.
- Configure the Firebase project's authorized domains to include the deployed frontend domain.
- Add both LLM API keys to the backend environment. Do not commit `.env` files or server-side API keys.

## Security note

The backend verifies Firebase ID tokens before accepting requests to `/api`. Conversation records are associated with the verified Firebase user ID. Cache namespaces are currently application-level groups, not per-user tenant boundaries; do not use namespace names as an access-control mechanism.

## Author

**Pratyush Singh**  
GitHub: [@pratyush1911](https://github.com/pratyush1911)
