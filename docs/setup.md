# Local Setup Guide

Step-by-step instructions to run the Support Ticket Management app locally. Schema and seed details follow [design.md](design.md).

---

## Prerequisites

Install before starting:

| Tool | Version | Verify |
|------|---------|--------|
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| PostgreSQL | 14+ | `psql --version` |

**macOS (Homebrew):**

```bash
brew install node postgresql@16
brew services start postgresql@16
```

**Ubuntu/Debian:**

```bash
sudo apt update && sudo apt install -y nodejs npm postgresql postgresql-contrib
sudo systemctl start postgresql
```

---

## Step 1 — Clone and open the project

```bash
cd /path/to/ticket-management
```

Project layout:

```
ticket-management/
├── backend/     # Express API, migrations, seeds
├── frontend/    # React SPA
└── docs/        # design.md, tasks.md
```

---

## Step 2 — Create PostgreSQL databases

Create a development database and a separate test database:

```bash
createdb ticket_management
createdb ticket_management_test
```

If `createdb` fails with a role error, create the DB as your OS user:

```bash
psql postgres -c "CREATE DATABASE ticket_management;"
psql postgres -c "CREATE DATABASE ticket_management_test;"
```

**Connection string format:**

```
postgres://<user>@localhost:5432/<database>
```

On macOS with Homebrew Postgres, `<user>` is usually your macOS username (run `whoami`).

---

## Step 3 — Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=3001
DATABASE_URL=postgres://YOUR_USER@localhost:5432/ticket_management
DEFAULT_USER_ID=00000000-0000-0000-0000-000000000001
CORS_ORIGIN=http://localhost:3000
```

Replace `YOUR_USER` with your Postgres username.

Install dependencies:

```bash
npm install
```

---

## Step 4 — Run database migrations

Migrations create `users`, `tickets`, and `comments` tables with foreign keys, check constraints, and indexes.

```bash
npm run migrate
```

**What this creates:**

| Table | Key columns | Constraints |
|-------|-------------|-------------|
| `users` | `id`, `name`, `email` | PK on `id`, UNIQUE on `email` |
| `tickets` | `title`, `description`, `priority`, `status`, `assigned_to`, `created_by`, timestamps | FK to `users`, CHECK on `priority` and `status` |
| `comments` | `ticket_id`, `message`, `created_by`, `created_at` | FK to `tickets` (CASCADE), FK to `users` |

Migration file: `backend/migrations/1730000000000_initial-schema.js`

Verify tables exist:

```bash
psql "$DATABASE_URL" -c "\dt"
```

Expected output includes `users`, `tickets`, `comments`, and `pgmigrations`.

---

## Step 5 — Load seed data

```bash
npm run seed
```

**Seed contents:**

| Entity | Count | Details |
|--------|-------|---------|
| Users | 5 | Alice, Bob, Carol, Dave, Eve (fixed UUIDs `…0001`–`…0005`) |
| Tickets | 10 | All statuses and priorities represented |
| Comments | 1–3 per ticket | Varied authors and messages |

Seed file: `backend/seeds/run.js`

Verify seed data:

```bash
psql "$DATABASE_URL" -c "SELECT status, COUNT(*) FROM tickets GROUP BY status;"
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM users;"
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM comments;"
```

Re-running `npm run seed` is safe: users are upserted; tickets are only inserted when the table is empty.

---

## Step 6 — Start the backend API

```bash
npm run dev
```

API available at:

- Health check: http://localhost:3001/health
- API base: http://localhost:3001/api

Quick smoke test:

```bash
curl http://localhost:3001/health
curl http://localhost:3001/api/users
curl http://localhost:3001/api/tickets
```

---

## Step 7 — Configure and start the frontend

Open a **new terminal**:

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

`frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:3001/api
```

UI opens at **http://localhost:3000**.

---

## Step 8 — Use the application

1. Open http://localhost:3000
2. Use the **Acting as** dropdown in the header to pick a seeded user
3. Browse tickets on the list page; use search and status filter
4. Click a ticket to view detail, change status (valid transitions only), and add comments
5. Create a new ticket via **New ticket**

---

## Step 9 — Run tests (optional)

**Backend unit tests** (no DB required for state machine tests):

```bash
cd backend
npx jest tests/stateMachine.test.js
```

**Backend integration tests** (requires test database):

```bash
cd backend
cp .env.test .env.test.local   # optional overrides
createdb ticket_management_test

# Set DATABASE_URL for test
export DATABASE_URL=postgres://YOUR_USER@localhost:5432/ticket_management_test
NODE_ENV=test npm run migrate
NODE_ENV=test npm run seed
npm test
```

**Frontend smoke test:**

```bash
cd frontend
CI=true npm test
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `role "postgres" does not exist` | Set `DATABASE_URL` to use your OS username, not `postgres` |
| `DATABASE_URL environment variable is required` | Create `backend/.env` from `.env.example` |
| `relation "tickets" does not exist` | Run `npm run migrate` in `backend/` |
| Empty ticket list in UI | Run `npm run seed`; confirm API returns data via `curl localhost:3001/api/tickets` |
| CORS errors in browser | Ensure `CORS_ORIGIN=http://localhost:3000` in `backend/.env` |
| Port 3001 in use | Change `PORT` in `backend/.env` and update `REACT_APP_API_URL` in frontend |

---

## Reset database

To start fresh:

```bash
cd backend
npm run migrate:down    # roll back migration
npm run migrate         # re-apply
npm run seed
```

Or drop and recreate:

```bash
dropdb ticket_management && createdb ticket_management
npm run migrate && npm run seed
```

---

## Related docs

- [design.md](design.md) — schema, API routes, architecture
- [../acceptance-criteria.md](../acceptance-criteria.md) — testable criteria
- [../README.md](../README.md) — project overview
