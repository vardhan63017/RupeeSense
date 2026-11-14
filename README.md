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
| Database   | MongoDB via Mongoose 8 (embedded file-backed MongoDB fallback for dev) |
| Auth       | JWT (jsonwebtoken) + bcryptjs password hashing    |
| AI         | Google Gemini / OpenAI (optional, tool-based & verified) |
| Jobs       | node-cron (daily summary generation)              |
| Testing    | Vitest + Supertest + mongodb-memory-server        |

### How Much Architecture Is Implemented (Status)

**Backend — ~95% of the planned MVP is implemented and working:**

- ✅ Layered architecture (Routes → Controllers → Services → Models) fully in place
- ✅ JWT auth: register, login, me, profile update; bcrypt hashing; auth middleware on all protected routes
- ✅ Transactions: full CRUD, filters (type/category/date/search), pagination, ledger totals, aggregations
- ✅ Categories: CRUD + archive + auto-seeded defaults per new user
- ✅ Budget engine: simple & smart modes, cycle-based daily allowance math, daily plan + history
- ✅ Dashboard: summary + breakdown (category splits, week-over-week comparison, planned-vs-actual series)
- ✅ AI assistant: intent detection → 8 verified backend "tools" → deterministic replies; optional Gemini/OpenAI grounded replies (falls back gracefully)
- ✅ Daily summary cron job (per-user timezone + notification time), notifications, 3-day backfill on startup
- ✅ Centralized error handling, health endpoint, JSON body limit, graceful shutdown

**Frontend — ~90% of the MVP UI is implemented:**

- ✅ Router with auth guards (RequireAuth / GuestOnly), nested routes under an AppShell layout
- ✅ Session context (persistent JWT in localStorage), shared transaction modal context
- ✅ 8 pages: Auth, Dashboard, Transactions, Income, Categories, Analytics, AI Assistant, Settings
- ✅ Reusable UI kit (StatCard, ChartCard, skeletons, empty/error states, buttons…), sidebar + mobile drawer
- ⏳ Charts are CSS-based (bars/progress) — no chart library yet

**Not yet implemented** → see the [Roadmap](#-roadmap--what-to-implement-next) at the bottom.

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
6. **AI Assistant** (`/api/ai`): User asks a question in plain English → server detects intent, runs a **verified tool** against the DB (`aiTools.js`), then optionally asks the LLM (Gemini or OpenAI) to phrase the answer using *only* that tool data — the AI can never invent numbers. No API key? Deterministic replies still work.
7. **Daily Summary Cron Job**: `node-cron` runs every minute (`jobs/dailySummaryJob.js`); users whose local wall-clock matches their notification time get a **DailySummary** + notification. On startup, the server also **backfills the last 3 missed days**.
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

**Money is stored as integer paise** (`amountPaise`) to avoid floating-point errors; dates are plain `YYYY-MM-DD` strings in the user's timezone.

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
| GET    | `/notifications`               | ✅   | List notifications                 |
| PATCH  | `/notifications/:id/read`      | ✅   | Mark notification read             |
| POST   | `/notifications/preferences`   | ✅   | Notification time/enabled settings |
| POST   | `/notifications/test-daily-summary` | ✅ | Force-generate today's summary  |
| GET    | `/health`                      | ❌   | Health check (db state, uptime)    |

*(All responses use the shape `{ success: boolean, data: ... }`.)*

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB *optional* — if no MongoDB is reachable / no `MONGODB_URI` is set, the server automatically starts an **embedded file-backed MongoDB** (stored in `server/.data/`), so the app runs with zero setup and data survives restarts.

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
- `MONGODB_URI` — point to your MongoDB, or leave empty for embedded mode
- `JWT_SECRET` — change in production
- `GEMINI_API_KEY` (or `OPENAI_API_KEY`) — *optional*, enables AI chat phrasing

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

## 🗄️ How to See the Database

**Where data lives depends on your `server/.env` mode:**

| Mode | When | Location |
|------|------|----------|
| Embedded (current default) | `MONGODB_URI` is empty | MongoDB data files in `server/.data/`, served by an embedded MongoMemoryServer started **by the backend process** |
| External | `MONGODB_URI` set (e.g. `mongodb://127.0.0.1:27017/rupeesense`) | Your own MongoDB server |

### Option A — while the backend is running (embedded mode)
The embedded DB only exists while `npm --prefix server run dev` is running. Connect any client to the URI printed at startup (`[db] Embedded MongoDB running at ...`, usually `mongodb://127.0.0.1:<random-port>/rupeesense`):

- **MongoDB Compass**: install it, click "New Connection", paste that URI → browse `rupeesense` → collections `users`, `transactions`, `categories`, `budgetplans`, `dailysummaries`, `notifications`.
- **mongosh**: `mongosh "mongodb://127.0.0.1:<port>/rupeesense"` then e.g. `db.transactions.find().sort({transactionDate:-1}).limit(5)`.

### Option B — run a real local MongoDB
1. Install MongoDB Community Server, start it (`mongod`).
2. Set `MONGODB_URI=mongodb://127.0.0.1:27017/rupeesense` in `server/.env`.
3. Restart the backend. Now connect Compass/mongosh to `mongodb://127.0.0.1:27017` — data is persistent and inspectable anytime.

### Option C — quick peek from the app/API
- In-app: Notifications bell, Analytics, and Settings pages are all reading live DB data.
- API: `curl http://localhost:5000/health` (shows `dbState`), or any `/api/...` endpoint with your JWT.

---

## 📂 Every File Explained

### Root
| File | What it does |
|------|--------------|
| `package.json` | Workspace root. Scripts `dev`/`build`/`preview` delegate to `client/`. |
| `README.md` | This documentation. |
| `.gitignore` | Ignores `node_modules`, `.data`, `.env`, build output, logs. |

### `client/` — React + Vite front-end (port 5173)

| File | What it does |
|------|--------------|
| `index.html` | SPA shell: Inter font, rupee favicon, mounts `#root`. |
| `vite.config.js` | Vite + React plugin; **proxies `/api` → `http://localhost:5000`** so the frontend and backend can talk with no CORS issues. |
| `tailwind.config.js` | Tailwind theme: brand greens (`#0F5132`), surface/ink colors, radii, shadows. |
| `postcss.config.js` | PostCSS with Tailwind + Autoprefixer. |
| `public/favicon.svg` | Rupee-sign favicon. |
| `src/main.jsx` | ReactDOM entry — renders `<App/>` in StrictMode, loads global CSS. |
| `src/App.jsx` | Wraps the app in `BrowserRouter` → `SessionProvider` → `TransactionProvider` → `AppRoutes`. |
| `src/routes/AppRoutes.jsx` | All routes. `RequireAuth` redirects guests to `/login`; `GuestOnly` keeps logged-in users out of auth pages. Nested pages render inside `AppShell`. |
| `src/app/SessionContext.jsx` | Auth state machine (`loading/guest/authenticated`): reads saved JWT, validates via `GET /auth/me`, exposes `login/register/logout/refreshUser`. |
| `src/app/TransactionContext.jsx` | Global add/edit income/expense modal state + `dataVersion` counter pages bump to refetch lists after changes. |
| `src/lib/api.js` | Tiny fetch wrapper: attaches `Authorization: Bearer <jwt>` from localStorage, unwraps `{success, data}`, throws typed `ApiRequestError`. |
| `src/lib/money.js` | Paise→₹ formatting (`rupees()`), date input formatting. |
| `src/styles/index.css` | Tailwind directives. |
| `src/styles/tokens.js` | Design tokens (colors, radii, spacing, shadows) mirroring the Tailwind config. |
| `src/layouts/index.js` | Barrel export for `AppShell`. |
| `src/components/layout/AppShell.jsx` | Authenticated page frame: sidebar (desktop) + topbar + mobile drawer + shared transaction modal. |
| `src/components/layout/Sidebar.jsx` | Nav links (Dashboard, Transactions, Income, Categories, Analytics, Assistant, Settings) with active state. |
| `src/components/layout/Topbar.jsx` | Top bar: page title, quick "Add expense" action, notification bell, profile menu. |
| `src/components/layout/MobileDrawer.jsx` | Slide-in nav for small screens. |
| `src/components/ui/*` | Reusable kit: `StatCard`, `ChartCard`, `PrimaryButton`, `SecondaryButton`, `PageHeader`, `SearchInput`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `NotificationButton` (unread count + mark-read), `ProfileMenu` (profile/logout). |
| `src/features/transactions/TransactionModal.jsx` | The big shared form: create/edit income or expense, category picker, payment method, date, validation, calls the transactions API. |
| `src/features/dashboard/dashboardFixtures.js` | Static placeholder data used while the dashboard loads / for visual reference. |
| `src/pages/AuthPage.jsx` | Login/register form; validates, calls session context, redirects home. |
| `src/pages/DashboardPage.jsx` | Headline metrics from `/dashboard/summary`: balance, today's allowance vs spent, cycle progress, category breakdown, recent transactions. |
| `src/pages/TransactionsPage.jsx` | Full ledger: filters (type/category/date/search), pagination, edit/delete, opens the shared modal. |
| `src/pages/IncomePage.jsx` | Income-only view + income-by-source summary. |
| `src/pages/CategoriesPage.jsx` | Manage categories: add, rename, recolor, archive/unarchive; shows per-category spend. |
| `src/pages/AnalyticsPage.jsx` | Charts from `/dashboard/breakdown`: 7-day bar chart, week-over-week comparison, expenses by category bars. |
| `src/pages/AssistantPage.jsx` | Chat UI for the AI coach: suggested questions, history context, engine badge (llm/deterministic), notices. |
| `src/pages/SettingsPage.jsx` | Profile name, budget plan form (simple/smart, income, commitments, savings, cycle), notification time toggle. |
| `src/pages/NotFoundPage.jsx` | 404 fallback. |

### `server/` — Express back-end (port 5000)

| File | What it does |
|------|--------------|
| `.env` / `.env.example` | Config: port, `MONGODB_URI` (empty = embedded), `JWT_SECRET`, timezone, optional `GEMINI_API_KEY`/`OPENAI_API_KEY`. |
| `tests/workflow.test.js` | Vitest + Supertest spec against in-memory Mongo: full user journey — register → plan → salary → expenses → balance/allowance/variance checks → multi-user isolation. |
| `src/server.js` | **Entry point**: connects DB → creates Express app → listens → starts cron job → backfills 3 missed summaries → graceful shutdown handlers. |
| `src/app.js` | Builds the Express app: JSON body limit (100kb), CORS (localhost:5173), `/health`, mounts all route groups under `/api`, error handlers. |
| `src/config/index.js` | Loads `.env` into a typed `config` object; `activeLlmProvider()` decides gemini/openai/none. |
| `src/config/db.js` | `connectDb()`: tries `MONGODB_URI` (5s timeout); otherwise starts an embedded MongoDB persisted in `server/.data` (WiredTiger). |
| `src/config/constants.js` | Shared enums: category names/colors, income sources, payment methods, transaction types, budget modes. |
| `src/models/User.js` | User schema: name, unique email, bcrypt `passwordHash`, settings (timezone, notification time/enable, currency); `comparePassword()`. |
| `src/models/Transaction.js` | Transaction schema: userId, income/expense type, **integer paise amount**, category (expense) or incomeSource (income) enforced by a pre-validate hook, payment method, `YYYY-MM-DD` date; compound indexes for fast user+date queries. |
| `src/models/Category.js` | Category schema: per-user unique lowercase name, hex color, icon, archive flag; `seedDefaultCategories()` creates the 6 defaults on registration. |
| `src/models/BudgetPlan.js` | One active plan per user: mode (simple/smart), monthly income, fixed commitments, planned savings, cycle start + length, timezone. |
| `src/models/DailySummary.js` | Per user+date snapshot: allowance, spent, variance, cumulative planned/actual, status, human message; **unique index prevents duplicates**. |
| `src/models/Notification.js` | In-app notification: type (daily_summary/info/alert), title, body, refDate, readAt; unique per (user, type, refDate). |
| `src/middleware/auth.js` | `requireAuth`: extracts Bearer token, verifies JWT, loads user, attaches `req.user`. |
| `src/middleware/errors.js` | 404 handler + central error mapper: `ApiError`, Mongoose `ValidationError`→400, `CastError`→400, duplicate key→409, else 500. |
| `src/utils/apiError.js` | `ApiError(status, code, message)` + `asyncHandler` wrapper so async route errors hit the error middleware. |
| `src/utils/jwt.js` | `signToken(userId)` / `verifyToken(token)`. |
| `src/utils/money.js` | Paise conversions, `₹` formatting with en-IN grouping. |
| `src/utils/time.js` | Timezone helpers (IST-aware): local date string, `todayLocal`, add/diff days, wall-clock time in zone, notification-time matching. |
| `src/routes/authRoutes.js` | `POST /register`, `POST /login`, `GET|PATCH /me`. |
| `src/routes/transactions.js` | CRUD on `/transactions` (all behind `requireAuth`). |
| `src/routes/categories.js` | CRUD + `/archive` on `/categories`. |
| `src/routes/budget.js` | `/budget-plan/current`, `POST /budget-plan`, `/daily-plan/today`, `/daily-plan/history`. |
| `src/routes/dashboard.js` | `/dashboard/summary`, `/dashboard/breakdown`. |
| `src/routes/ai.js` | `POST /ai/chat`: validates message (≤500 chars), calls `answerQuestion`, returns reply + engine + notice when no LLM key. |
| `src/routes/notifications.js` | List, preferences (GET/POST), mark read, `test-daily-summary` (manual trigger). |
| `src/controllers/authController.js` | Validates register/login input, hashes passwords, seeds default categories, returns JWT + safe user JSON. |
| `src/controllers/transactionController.js` | Thin layer over transaction service; serializes with both paise and rupees, joins category name/color. |
| `src/controllers/categoryController.js` | Category CRUD + ownership checks + duplicate-name guards. |
| `src/controllers/budgetController.js` | Plan save/read, today's allowance, history loop building per-day breakdowns. |
| `src/controllers/dashboardController.js` | Pass-through to dashboard service. |
| `src/controllers/notificationController.js` | List/serialize notifications, preference updates, mark read, manual summary trigger. |
| `src/services/transactionService.js` | Core ledger logic: amount parsing (rupees or paise, never both), date/ownership/category validation, CRUD, plus aggregations: ledger totals, spend-by-date map, per-day income/expense, category breakdown with shares. |
| `src/services/budgetService.js` | The **daily-allowance engine**: `computeDailyBreakdown` (allowance = available ÷ cycle days, last-day remainder, cumulative planned vs actual, status: exceeded/on_track/within_budget/no_plan), plan upsert with validation. |
| `src/services/dashboardService.js` | Composes summary (balance, cycle, daily plan, breakdown, planned-vs-actual series, recent txns) and breakdown (income/expense by category, week-over-week, 7-day series). |
| `src/services/summaryService.js` | Builds the daily message from plan status, duplicate-safe upsert into `DailySummary`, creates the notification, backfills missed days. |
| `src/services/aiTools.js` | The 8 **verified tools** the assistant uses: balance, income summary, expense summary, category spending, daily budget status, monthly variance, recent transactions, weekly comparison — all computed from real DB aggregations. |
| `src/services/aiService.js` | Intent detection (regex rules), tool dispatch, deterministic reply writer, and optional LLM calls (Gemini/OpenAI REST) constrained to tool data + short chat history. |
| `src/services/aiConstants.js` | Engine name constants (`deterministic` / `llm`). |
| `src/services/notificationService.js` | List with unread count, update preferences, mark read. |
| `src/jobs/dailySummaryJob.js` | node-cron every minute: for each user with notifications on, when local wall-clock == notification time → generate summary + notification (idempotent). |

---

## 💡 Key Behaviours to Know

- **Works without any setup**: no Mongo? embedded file-backed DB. No AI key? deterministic tool-based assistant.
- **AI is grounded**: the LLM answers only through verified tool data against *your real records*, never fake numbers.
- **Timezone-aware**: daily sums, plans, and summaries respect the user's timezone (default `Asia/Kolkata`).
- **Missed summaries auto-backfilled**: last 3 days are regenerated on server start.
- **Money-safe**: integer paise storage; rupee input is converted and validated.
- **JSON-only body limit** (100kb) and centralised error handling via middleware.

---

## 🗺️ Roadmap — What to Implement Next

### High priority (completes the MVP)
1. **Real chart library on Analytics/Dashboard** — swap CSS bars for Recharts/Chart.js (line for planned-vs-actual, donut for categories).
2. **Real MongoDB in production** — the embedded DB is single-process dev-only; add deployment docs (Atlas/local mongod) + migrations/indexes review.
3. **Refresh tokens & logout-everywhere** — currently one 7-day JWT in localStorage; consider httpOnly cookies, token rotation, and revocation.
4. **Export data** — CSV export of transactions (backend streaming) — easy win.
5. **Edit/delete daily summaries & notification preferences UX polish** — surface `notificationTime` editing in Settings fully (currently POST exists but the form is basic).

### Medium priority
6. **Monthly/weekly reports** — aggregated email or in-app report (extend `summaryService`).
7. **Recurring transactions** — e.g. auto-record rent/subscriptions (new model + cron).
8. **Multi-currency** — schema already has `currency` field; add conversion & display.
9. **Full timezone support** — `utils/time.js` only supports fixed-offset zones (IST); add DST-aware zones (Intl API or luxon).
10. **Rate limiting & security hardening** — express-rate-limit, helmet, account lockout after failed logins.
11. **Frontend tests** — Vitest/Testing Library for pages and contexts (backend has tests, frontend doesn't yet).
12. **Onboarding flow** — guided first-run: set income → pick categories → first plan.

### Bigger bets
13. **UPI/SMS parser** — the project is named "UPI": parse Indian bank/UPI SMS or statements to auto-create transactions (`source: 'sms'` instead of only `'manual'`).
14. **Receipt OCR** — upload bill photos → extract amount/merchant (vision LLM).
15. **Goals & savings tracking** — piggybank goals feeding into the smart budget mode.
16. **PWA + push notifications** — installable app, web-push for the daily summary instead of in-app only.
17. **WebSocket/real-time** — live notification delivery instead of polling.
18. **Admin/analytics for engagement** — track DAU, feature usage.
