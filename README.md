# 💸 RupeeSense — Personal Finance & AI Expense Tracker

RupeeSense is a full-stack personal finance app that helps users track income & expenses, set budget plans, and get a daily AI-powered money coach. It shows where your money goes, what's left to spend each day ("safe-to-spend"), and answers natural-language questions about your money.

---

## 🏗️ Architecture Overview

The project is a classic **client–server (monorepo workspace)** setup:

```
┌──────────────────────────────┐         ┌───────────────────────────────────┐
│  client/  (React + Vite)     │  /api   │  server/  (Node.js + Express)     │
│  Runs on :5173               │ ──────► │  Runs on :5000                    │
│                              │  proxy  │                                   │
│  Pages:                      │         │  Layers:                          │
│   • Dashboard                │         │   Routes → Controllers →          │
│   • Transactions             │         │   Services → Models               │
│   • Income                   │         │                                   │
│   • Analytics                │         │  Persistence:                     │
│   • Categories               │         │   MongoDB (Mongoose)              │
│   • Budget Assistant (AI)    │         │   (auto-fallback: embedded        │
│   • Settings                 │         │    in-memory MongoDB)             │
└──────────────────────────────┘         └───────────────────────────────────┘
                                                      │
                                        ┌─────────────┴──────────────┐
                                        │  node-cron daily job       │
                                        │  (AI daily summaries)      │
                                        └────────────────────────────┘
```

### Tech Stack

| Layer      | Technology                                        |
|------------|---------------------------------------------------|
| Front-end  | React 18, Vite 6, React Router 6, Tailwind CSS, Lucide icons |
| Back-end   | Node.js (ES Modules), Express 4                   |
| Database   | MongoDB via Mongoose 8 (embedded in-memory MongoDB fallback for dev) |
| Auth       | JWT (jsonwebtoken) + bcryptjs password hashing    |
| AI         | Google Gemini / OpenAI (optional, tool-based & verified) |
| Jobs       | node-cron (daily summary generation)              |
| Testing    | Vitest + Supertest + mongodb-memory-server        |

---

## 🔄 How the System Works (Request Flow)

1. **User opens the app** → React SPA loads from Vite (port **5173**).
2. All browser requests go to `/api/...`. Vite's dev server **proxies** them to the Express backend on port **5000** (see `client/vite.config.js`), so there are no CORS issues in development.
3. **Authentication**: register/login → server hashes the password (bcrypt) and returns a **JWT**. The client stores it and attaches it to protected requests; server middleware `requireAuth` validates it.
4. **Data operations**: Route → Controller → Service → Model pattern:
   - `routes/` define URLs (e.g. `POST /api/transactions`)
   - `controllers/` validate input & call services
   - `services/` contain business logic (budget math, summaries, dashboards)
   - `models/` are Mongoose schemas saved to MongoDB
5. **Dashboard/Analytics**: Aggregation services compute spend breakdowns, income vs. expense, safe-to-spend per day, category totals, etc.
6. **AI Assistant** (`/api/ai`): User asks a question in plain English → server calls the LLM (Gemini or OpenAI) **which is restricted to tool calls** (`aiTools.js`) — the AI must query real, verified data from the DB instead of inventing numbers. If no API key is set, the system still works using deterministic fallback tools.
7. **Daily Summary Cron Job**: `node-cron` runs a scheduled job (`jobs/dailySummaryJob.js`) each day that generates a **DailySummary** per user (AI-generated insights + notifications). On startup, the server also **backfills the last 3 missed days** so no summary is lost.
8. **Graceful shutdown**: On `SIGINT`/`SIGTERM`, the HTTP server and Mongo connection close cleanly.

### Data Models

| Model            | Purpose                                             |
|------------------|-----------------------------------------------------|
| `User`           | Account, auth, settings/timezone                    |
| `Transaction`    | Income/expense entries (amount, category, date…)    |
| `Category`       | User expense categories (incl. defaults)            |
| `BudgetPlan`     | Planned monthly category budgets                    |
| `DailySummary`   | AI/deterministic daily insight per user             |
| `Notification`   | In-app notifications (summaries, alerts)            |

---

## 📡 API Overview (base: `/api`)

| Method | Endpoint                       | Auth | Description                        |
|--------|--------------------------------|------|------------------------------------|
| POST   | `/auth/register`               | ❌   | Create account                     |
| POST   | `/auth/login`                  | ❌   | Login → JWT token                  |
| GET    | `/auth/me`                     | ✅   | Current user profile               |
| PATCH  | `/auth/me`                     | ✅   | Update profile/settings            |
| GET/POST | `/transactions/`             | ✅   | List / create transactions         |
| GET/PATCH/DELETE | `/transactions/:id`  | ✅   | Read / edit / delete a transaction |
| GET/POST | `/categories/`               | ✅   | List / create categories           |
| PATCH  | `/categories/:id`              | ✅   | Update category                    |
| POST   | `/categories/:id/archive`      | ✅   | Archive category                   |
| GET    | `/budget-plan/current`         | ✅   | Current monthly budget plan        |
| POST   | `/budget-plan`                 | ✅   | Save budget plan                   |
| GET    | `/daily-plan/today`            | ✅   | Today's "safe-to-spend" plan       |
| GET    | `/daily-plan/history`          | ✅   | Past daily plans                   |
| GET    | `/dashboard/summary`           | ✅   | Dashboard headline metrics         |
| GET    | `/dashboard/breakdown`         | ✅   | Category breakdown / analytics     |
| POST   | `/ai/chat`                     | ✅   | AI money-coach chat                |
| GET    | `/api/notifications`           | ✅   | List notifications                 |
| PATCH  | `/notifications/:id/read`      | ✅   | Mark notification read             |
| GET    | `/health`                      | ❌   | Health check (db state, uptime)    |

*(All responses use the shape `{ success: boolean, data: ... }`.)*

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB *optional* — if no MongoDB is reachable, the server automatically starts an **embedded in-memory MongoDB**, so the app runs with zero setup. Data in that mode lives only in `.data/` and while the process is running.

### 1. Install dependencies
```bash
npm install                      # workspace root (no deps needed, scripts)
npm --prefix server install      # backend
npm --prefix client install      # frontend
```

### 2. Configure the backend
```bash
cd server
cp .env.example .env             # Windows: copy .env.example .env
```
Edit `server/.env`:
- `MONGODB_URI` — point to your MongoDB, or leave it to fall back to embedded mode
- `JWT_SECRET` — change in production
- `GEMINI_API_KEY` (or `OPENAI_API_KEY`) — *optional*, enables AI chat replies

### 3. Run the app (two terminals)
```bash
# Terminal 1 — backend (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — frontend (http://localhost:5173)
npm --prefix client run dev
```

Then open **http://localhost:5173**, register an account, and start tracking.

### Tests
```bash
npm --prefix server test         # Vitest + Supertest API workflow tests
```

### Production build
```bash
npm run build                    # builds the React client (client/dist)
npm run preview                  # preview the built client
npm --prefix server start        # start backend in production mode
```

---

## 📂 Folder Structure

```
UPI/
├── package.json              # Workspace root scripts
├── client/                   # React + Vite front-end (port 5173)
│   └── src/
│       ├── pages/            # Dashboard, Transactions, Income, Analytics,
│       │                     # Categories, Assistant (AI), Settings, Auth
│       ├── features/         # Feature modules (dashboard, transactions)
│       ├── components/       # ui / common / layout components
│       ├── layouts/          # Page shells (sidebar, headers)
│       ├── routes/           # Route definitions
│       └── lib/              # API client & helpers
└── server/                   # Express back-end (port 5000)
    ├── .env.example          # Environment template
    ├── tests/                # Vitest workflow tests
    └── src/
        ├── server.js         # Entry point: DB connect → listen → cron → backfill
        ├── app.js            # Express app, CORS, route mounting
        ├── config/           # Env config + DB connection
        ├── routes/           # URL definitions
        ├── controllers/      # Request handling
        ├── services/         # Business logic (budget, dashboard, AI, summaries)
        ├── middleware/       # JWT auth, error handling
        ├── models/           # Mongoose schemas
        ├── jobs/             # node-cron daily summary job
        └── utils/            # Shared helpers
```

---

## 💡 Key Behaviours to Know

- **Works without any setup**: no Mongo? embedded in-memory DB. No AI key? deterministic tool-based assistant.
- **AI is grounded**: the LLM answers only through verified tool calls against *your real data*, never fake numbers.
- **Timezone-aware**: daily sums, plans, and summaries respect the user's timezone (default `Asia/Kolkata`).
- **Missed summaries auto-backfilled**: last 3 days are regenerated on server start.
- **JSON-only body limit** (100kb) and centralised error handling via middleware.
