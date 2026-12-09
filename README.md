# 🎓 StudySync — Seamless Learning for Brighter Futures

[![Live Application](https://img.shields.io/badge/Production-Live%20on%20Vercel-success?style=for-the-badge&logo=vercel)](https://study-sync-nine-lyart.vercel.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![React 19](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)

A modern, full-stack collaborative educational platform and interactive study suite developed by **Achintya Anand (IIT Roorkee)** featuring **AI Semantic Vector Search**, **Spaced Repetition Flashcards**, **Synchronized Pomodoro Focus Rooms with Web Audio Soundscapes**, **Live Markdown Notes**, and **Curated Course Vaults**.

---

## 🌐 Live Production Deployment

* 🚀 **Web App**: **[https://study-sync-nine-lyart.vercel.app/](https://study-sync-nine-lyart.vercel.app/)**
* ⚡ **Health Check API**: **[https://study-sync-nine-lyart.vercel.app/api/health](https://study-sync-nine-lyart.vercel.app/api/health)**
* 📊 **Analytics API**: **[https://study-sync-nine-lyart.vercel.app/api/stats](https://study-sync-nine-lyart.vercel.app/api/stats)**
* 📦 **GitHub Repository**: **[https://github.com/achintyaa-crypto/studysync-ai-study-hub](https://github.com/achintyaa-crypto/studysync-ai-study-hub)**

---

## 🌟 System Architecture

```text
                  +-----------------------------------+
                  |           React 19 + Vite         |
                  |     (SPA with Context API)        |
                  +-----------------+-----------------+
                                    |
                            HTTP / REST JSON
                                    |
                                    v
                  +-----------------+-----------------+
                  |          Express.js API           |
                  |     (Node.js ESM + Middleware)    |
                  +--------+--------+--------+--------+
                           |        |        |
        +------------------+        |        +------------------+
        v                           v                           v
+---------------+           +---------------+           +---------------+
|    MongoDB    |           |  Hugging Face |           |   Cloudinary  |
|  (Mongoose)   |           | (Inference API|           |  Object Cloud |
|               |           | Embeddings)   |           |    Storage    |
+---------------+           +---------------+           +---------------+
```

---

## 🚀 Key Features

1. **AI Semantic Vector Search & Ranking**:
   - Uses dense MiniLM embeddings to match conceptual meanings behind study queries beyond simple keywords.
   - Fallback normalized vector similarity engine ensures 100% uptime.

2. **3D Spaced Repetition Flashcards & Quiz Engine**:
   - Interactive 3D flip card animations.
   - Tracks mastery states (`I Know It` vs `Needs Review`).
   - Custom deck creator with local storage persistence.

3. **Pomodoro Focus Timer & Web Audio Soundscapes**:
   - Circular SVG animated progress ring with 25/5/15 minute modes.
   - Built-in browser-synthesized ambient sounds (**Soft Rain**, **Lofi Beat**, **Cafe Acoustics**, **White Noise**) with zero external audio file dependencies.

4. **Live Markdown Note Pad**:
   - Formatting toolbar with code syntax, headers, and checklists.
   - Auto-saves locally and exports to `.md` or `.txt`.

5. **Study Milestone Kanban Board**:
   - Track syllabus progress across `To-Do`, `In-Progress`, and `Mastered` columns with priority tags and deadline badges.

6. **SyncAI Academic Assistant**:
   - Interactive 24/7 tutor bot for instant concept breakdowns, executive study summaries, and custom quiz generation.

7. **Multi-Theme Design System**:
   - 🌌 **Aurora Dark** (Default)
   - ☀️ **Clean Light**

---

## 🛠️ Technology Stack

* **Frontend**: React 19, Vite, React Router 7, Lucide Icons, Canvas Confetti, Vanilla CSS Custom Properties & Glassmorphism.
* **Backend**: Node.js, Express.js (ESM), Mongoose (MongoDB ODM), Helmet, CORS, Morgan, Rate Limit.
* **Security & Auth**: JWT (JSON Web Tokens), bcryptjs password hashing, Role-Based Access Control (RBAC).
* **AI & Document Processing**: Hugging Face Inference API (`sentence-transformers/all-MiniLM-L6-v2`), `pdf-parse` for text extraction.
* **Cloud Storage**: Cloudinary Object Storage.
* **Email System**: Nodemailer with Gmail SMTP transporter for responsive HTML welcome emails and weekly study starter kits.
* **Testing**: Node.js Test Runner (`node --test`).

---

## ⚡ Getting Started Locally

### 1. Prerequisites
* Node.js >= 18.0.0
* MongoDB Atlas cluster or Local MongoDB instance

### 2. Environment Configuration
Copy `.env.example` in `server/`:
```bash
cp server/.env.example server/.env
```

### 3. Installation
```bash
npm run install:all
```

### 4. Running Locally
```bash
# Start backend API (http://localhost:5001)
npm run server

# Start frontend Vite dev server (http://localhost:5173)
npm run client
```

### 5. Automated Tests
```bash
npm test
```

---

## 📋 API Endpoints Reference

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Register new student/contributor | Public |
| **POST** | `/api/auth/login` | Log in and receive JWT token | Public |
| **GET** | `/api/auth/me` | Fetch authenticated profile & bookmarks | Private |
| **GET** | `/api/notes` | Hybrid semantic search and filter notes | Public |
| **POST** | `/api/notes` | Upload note with PDF extraction & embeddings | Private |
| **GET** | `/api/notes/:id` | View note details & comments | Public |
| **POST** | `/api/notes/:id/upvote` | Toggle note upvote | Private |
| **POST** | `/api/notes/:id/bookmark` | Toggle saved note | Private |
| **POST** | `/api/notes/:id/comments` | Add discussion comment | Private |
| **GET** | `/api/courses` | List catalog courses with counts | Public |
| **POST** | `/api/courses` | Create new course entry | Contributor/Admin |
| **GET** | `/api/flashcards` | Fetch public & private study decks | Public |
| **POST** | `/api/flashcards` | Create custom flashcard deck | Private |
| **GET** | `/api/tasks` | Get user's Kanban study milestones | Private |
| **POST** | `/api/tasks` | Create Kanban study milestone | Private |
| **POST** | `/api/ai/ask` | Query SyncAI assistant / generate quiz | Public |
| **GET** | `/api/stats` | Platform-wide metrics & leaderboard | Public |

---

## 👨‍💻 Author & Ownership

* **Creator**: Achintya Anand
* **Institution**: Indian Institute of Technology Roorkee (IIT Roorkee)
* **Email**: achintyaa3915@gmail.com
* **GitHub**: [@achintyaa-crypto](https://github.com/achintyaa-crypto)
* **Project**: StudySync Educational Platform
