# 🎓 StudySync

[![Live Application](https://img.shields.io/badge/Production-Live%20on%20Vercel-success?style=for-the-badge&logo=vercel)](https://study-sync-nine-lyart.vercel.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-v22-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![React 19](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)

A full-stack study platform built by **Achintya Anand (IIT Roorkee)**: a shared library of course notes with keyword search, plus a set of browser-based study tools (flashcards, Kanban board, Pomodoro timer, Markdown pad) and a template-based study assistant.

* 🚀 **Web app**: <https://study-sync-nine-lyart.vercel.app/>
* ⚡ **Health check**: <https://study-sync-nine-lyart.vercel.app/api/health>
* 📦 **Repository**: <https://github.com/achintyaa-crypto/Study-Sync->

---

## What it actually does

| Area | Behaviour (as implemented) |
| :--- | :--- |
| **Notes library** | Users register, upload notes (PDF/Office/text/image, or text only), upvote, bookmark and comment. Each course has a page listing its notes. |
| **Search** | **Keyword search**: the query is matched literally (case-insensitive) against title, description, course code/title and tags, combined with department / semester / course / tag filters and pagination. **Optional re-rank**: if `HUGGINGFACE_API_KEY` is set, matches are re-ordered by cosine similarity between the query embedding and the note's stored embedding (`all-MiniLM-L6-v2`, 384-d) blended with a title/course/tag match boost. Without the key, matches are ordered by that text-match boost, then upvotes. This is **not** a vector search: there is no vector index, and a note with no keyword overlap with the query is never returned. |
| **Upload-time duplicate warning** | New notes get an embedding; it is compared against up to 300 top-voted notes of the same course (only vectors with the same dimension are compared) and a warning is returned if similarity ≥ 0.88. Without a Hugging Face key the embedding is a local hashed bag-of-words (128-d), which only catches near-identical wording. |
| **Authentication** | Email + password (bcrypt). The server returns a **JWT** that the React client keeps in `localStorage` and sends as `Authorization: Bearer …`. There are **no cookies**. Roles: `student`, `contributor`, `moderator`, `admin`. |
| **SyncAI tutor** | **Template based**: canned explanation / summary / quiz responses that echo your prompt. It does not call a language model. |
| **Flashcards** | The UI keeps decks in the **browser (`localStorage`)**. "Spaced repetition" is limited to a 3-level mastery label (`new` / `review` / `mastered`) with a review counter; there is no scheduling algorithm. The server also has deck/card endpoints (owner-only edits) that the current UI does not call. |
| **Kanban board** | Stored in the **browser (`localStorage`)**. The server has per-user task endpoints that the current UI does not call. |
| **Pomodoro** | A **local timer** (25/5/15 min) with ambient sounds synthesised in the browser by the Web Audio API. There are no shared/synchronised rooms. |
| **Markdown pad** | Auto-saved in `localStorage`; export to `.md` / `.txt`. |
| **Email** | Welcome and newsletter-confirmation emails via SMTP (Nodemailer), only if `SMTP_USER`/`SMTP_PASS` are set. |

## Architecture

```text
React 19 + Vite SPA  --->  Express API (Node, ESM)  --->  MongoDB (Mongoose)
                                  |-- Cloudinary (file storage, required for file uploads)
                                  |-- Hugging Face Inference API (optional, search re-rank + embeddings)
                                  `-- SMTP (optional, emails)
```

Deployed on Vercel: the client is built to `dist/`, and every `/api/*` request is rewritten to the single serverless function `api/index.js`, which exports the Express app from `server/src/app.js` (see `vercel.json`). The root `package.json` lists the server's runtime dependencies on purpose, because Vercel installs the function's dependencies from the root.

---

## Getting started

**Prerequisites:** Node.js 22 (what CI uses; the test database library needs ≥ 20.19) and a MongoDB Atlas cluster or local MongoDB.

```bash
cp server/.env.example server/.env     # then edit; JWT_SECRET and MONGODB_URI are required
npm run install:all
npm run server      # API on http://localhost:5001
npm run client      # Vite dev server on http://localhost:5173 (proxies /api)
```

### Environment variables (`server/.env`)

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `MONGODB_URI` | yes | MongoDB connection string. Requests get `503` while it is unreachable; the next request retries. |
| `JWT_SECRET` | yes | Signing secret (≥ 32 random characters). The server **refuses to start** without it (no built-in fallback; only `NODE_ENV=test` uses a fixed test secret). |
| `JWT_EXPIRE` | no | Token lifetime, default `7d`. |
| `CLIENT_URL` | for cross-origin clients | Comma-separated list of allowed CORS origins, matched exactly (e.g. `https://app.example.com,http://localhost:5173`). Localhost dev origins are added automatically outside production. If the client is served from the same origin as the API, CORS is not involved. |
| `TRUST_PROXY` | no | Number of proxy hops to trust for client IPs (default `1` on Vercel, otherwise `0`, so a spoofed `X-Forwarded-For` cannot dodge rate limits). Set it explicitly when running behind your own reverse proxy. |
| `RATE_LIMIT_MAX`, `LOGIN_RATE_LIMIT_MAX`, `REGISTER_RATE_LIMIT_MAX`, `NEWSLETTER_RATE_LIMIT_MAX` | no | Override rate limits (defaults below). |
| `HUGGINGFACE_API_KEY`, `HUGGINGFACE_EMBEDDING_URL` | no | Enables embedding re-rank of search results. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | for file uploads | Without them, uploading a file fails with `502` (text-only notes still work). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | no | Outgoing email. |
| `MAX_FILE_SIZE` | no | Upload limit in bytes (default 15 MB). |
| `SEED_DEMO` | no | `true` seeds demo data **including an admin account with a known password**. Local use only, never on a public deployment. |

### Creating the first admin

Self-registration always creates a `student`; the `role` field in a register request is ignored. Promote the first admin directly in the database, for example in `mongosh`:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

After that, admins can change roles with `PATCH /api/auth/users/:id/role` (`{ "role": "moderator" }`).

### Tests

```bash
npm test                    # from the repo root, or: npm test --prefix server
```

* `server/tests/unit.test.js`, `server/tests/db.test.js` need no database (embeddings, parameter parsing, regex escaping, env/CORS config, upload filter, behaviour when MongoDB is down).
* `server/tests/api.test.js` is a supertest integration suite against a real in-memory MongoDB (`mongodb-memory-server`). It covers role escalation, flashcard/task ownership, search edge cases and limits, upvote concurrency, authentication, uploads, CORS and rate limiting. The first run downloads a `mongod` binary, so it needs internet access; later runs use the cached binary.
* CI (`.github/workflows/ci.yml`) runs a syntax check, the test suite and the client build.

### Benchmark

```bash
npm run bench --prefix server        # optional: node server/scripts/bench.js --notes=5000 --runs=30
```

Seeds synthetic notes in an in-memory MongoDB and prints, from real measurements on your machine: `explain('executionStats')` for the list queries without vs with the indexes, response payload bytes with vs without the `embedding`/`content` projection, and the number of database operations for `GET /notes/:id` (previous sequential implementation vs the current one).

---

## API reference

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| POST | `/api/auth/register` | Register (always role `student`) | Public, rate limited |
| POST | `/api/auth/login` | Log in, receive JWT | Public, rate limited |
| POST | `/api/auth/newsletter` | Subscribe an email | Public, rate limited |
| GET | `/api/auth/me` | Current profile and bookmarks | Private |
| PUT | `/api/auth/profile` | Update name / university / major / avatar | Private |
| PATCH | `/api/auth/users/:id/role` | Change a user's role | Admin |
| GET | `/api/notes` | List/search notes. Query: `query`, `courseCode`, `department`, `semester`, `tags`, `sort` (`relevance`\|`upvotes`\|`newest`\|`views`), `limit` (1–50, default 30), `page`. Returns `notes`, `count`, `total`, `page`, `limit`, `hasMore`, `ranking` | Public |
| POST | `/api/notes` | Create a note (multipart, optional file) | Private |
| GET | `/api/notes/:id` | Note detail with comments | Public |
| DELETE | `/api/notes/:id` | Delete a note | Author / moderator / admin |
| POST | `/api/notes/:id/upvote` | Toggle upvote | Private |
| POST | `/api/notes/:id/bookmark` | Toggle bookmark | Private |
| POST | `/api/notes/:id/comments` | Add comment | Private |
| GET / POST | `/api/courses` | List / create courses | Public / contributor+ |
| GET | `/api/courses/:code` | Course with its notes | Public |
| GET / POST | `/api/flashcards` | List visible decks / create a deck | Public / Private |
| PUT | `/api/flashcards/:deckId/cards/:cardId` | Set card mastery | Deck owner / admin |
| DELETE | `/api/flashcards/:id` | Delete a deck | Owner / moderator / admin |
| GET / POST | `/api/tasks` | List / create own tasks | Private |
| PUT / DELETE | `/api/tasks/:id` | Update / delete own task | Owner |
| POST | `/api/ai/ask` | Template-based tutor reply | Public |
| GET | `/api/stats` | Platform counts and leaderboard | Public |
| GET | `/api/health` | Liveness (does not need the database) | Public |

---

## Security notes

**What is enforced**

* Passwords hashed with bcrypt; login returns the same message (and burns the same hashing time) for unknown email and wrong password.
* Roles can only be changed by an admin; registration ignores any client-supplied role.
* Ownership checks on flashcard decks (update/delete), tasks and notes.
* Request validation: types and lengths of body fields, ObjectIds, and every search parameter (non-string values such as `?courseCode[$ne]=x` are rejected). Search text is regex-escaped, query length is capped at 100 characters, `limit` is clamped to 1–50, `sort` is whitelisted.
* CORS: exact origin allowlist from `CLIENT_URL`.
* Rate limits per IP: general 1000 / 15 min on `/api`; login 20 failed attempts / 15 min; register 20 / hour; newsletter 10 / hour. JSON and form bodies are limited to 1 MB.
* Uploads: the file extension (final extension, case-insensitive) **and** its declared MIME type must both be allowed and belong together; the temporary file is deleted after every upload attempt.
* `helmet` security headers; stack traces and internal error messages are not sent in production.

**Known limits**

* The JWT is stored in `localStorage`, so any XSS bug would expose it. Tokens last 7 days and cannot be revoked server-side.
* The rate limiter uses an in-memory store. On Vercel every function instance has its own counters, so the effective limit is per instance, not global; a shared store (e.g. Redis) would be needed for a strict guarantee.
* The upload MIME type is declared by the client and file contents are not scanned.
* Content Security Policy is disabled (`helmet` default CSP off).
* View counts only increase for signed-in readers other than the author and are not de-duplicated per user.
* No email verification or password reset flow; the register endpoint reveals whether an email is already registered.
* Upvote counters are updated atomically per request but not inside a database transaction.
* The duplicate check without a vector index is a bounded scan (300 notes per course).
* The old `$text` index on notes was removed from the schema because search never used it. If your database already has it, you can drop it (list them with `db.notes.getIndexes()`, then `db.notes.dropIndex("<text index name>")`; do NOT use `dropIndexes()`, which drops every index). Mongoose creates the new indexes on startup.

---

## 👨‍💻 Author

**Achintya Anand**, IIT Roorkee · [@achintyaa-crypto](https://github.com/achintyaa-crypto)

Licensed under the MIT License.
