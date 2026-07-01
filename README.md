# Ticket Management

Full-stack support ticket management system: React SPA, Express REST API, and PostgreSQL. Create and assign tickets, search and filter the list, change status through a backend-enforced state machine, and add comments. No authentication in Core — the acting user is selected in the UI and sent via `X-User-Id` on write requests.

## Prerequisites

- Node.js 18+
- npm
- PostgreSQL 14+

## Quick start

For detailed step-by-step instructions (including troubleshooting), see **[docs/setup.md](docs/setup.md)**.

### 1. Create databases

```bash
createdb ticket_management
createdb ticket_management_test
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env if your Postgres credentials differ
npm install
npm run migrate
npm run seed
npm run dev
```

API runs at **http://localhost:3001** (`GET /health` → `{ "status": "ok" }`, REST prefix `/api`).

### 3. Frontend setup

```bash
cd frontend
cp .env.example .env
# Set REACT_APP_API_URL=http://localhost:3001/api if needed
npm install
npm start
```

UI runs at **http://localhost:3000**.

## What the app does

### Frontend routes

| Route | Description |
|-------|-------------|
| `/` | Ticket list with debounced keyword search and status filter |
| `/tickets/new` | Create ticket (title, description, priority, assignee) |
| `/tickets/:id` | Detail view: inline edit, status transitions, comment thread |
| `/tickets/:id/edit` | Standalone edit form (same fields as inline edit on detail) |

The header **User picker** chooses the acting user for writes. The selection is stored in `localStorage` (`currentUserId`) and sent as `X-User-Id` on non-GET API requests.

### Ticket status state machine

Valid transitions (enforced on the backend):

| From | To |
|------|-----|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |

`Closed` and `Cancelled` are terminal — no further status changes. Title, description, priority, and assignee remain editable in terminal states.

Invalid transitions return **422**. Status cannot be changed via `PATCH` (use the transitions endpoint).

## Environment variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | API port | `3001` |
| `DATABASE_URL` | Postgres connection string | required |
| `DEFAULT_USER_ID` | Fallback acting user when `X-User-Id` is omitted | `00000000-0000-0000-0000-000000000001` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:3000` |

### Frontend (`frontend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend API base URL (includes `/api`) | `http://localhost:3001/api` |

## Scripts

### Backend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API with file watch |
| `npm start` | Start API |
| `npm run migrate` | Run database migrations |
| `npm run migrate:down` | Roll back last migration |
| `npm run seed` | Load seed users, tickets, and comments |
| `npm test` | Run unit + integration tests |
| `npm run test:setup` | Migrate and seed the test database (`NODE_ENV=test`) |

### Frontend

| Command | Description |
|---------|-------------|
| `npm start` | Start dev server |
| `npm run build` | Production build |
| `npm test` | Run frontend tests |

## Running tests

Integration tests require a separate test database. `backend/.env.test` sets `DATABASE_URL` to `ticket_management_test`.

```bash
cd backend
createdb ticket_management_test
npm run test:setup    # migrate + seed test DB
npm test
```

**Backend test suites**

| File | Type | Coverage |
|------|------|----------|
| `tests/stateMachine.test.js` | Unit | Allowed and invalid transition pairs |
| `tests/ticketListQuery.test.js` | Unit | List query builder, ILIKE escape, status filter parsing |
| `tests/tickets.integration.test.js` | Integration | CRUD, `POST .../transitions`, search/filter, comments |

**Frontend test suites:** `App.test.js`, `TicketListPage.test.js` (search debounce, status filter).

## API overview

Base URL: `http://localhost:3001/api` · Content-Type: `application/json`

### Routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check (outside `/api`) |
| GET | `/api/users` | List seeded users (`id`, `name`, `email`) |
| GET | `/api/tickets` | List tickets — query `q` (search title/description), `status` (single or comma-separated) |
| GET | `/api/tickets/:id` | Ticket detail + `comments[]` + `allowedTransitions[]` |
| POST | `/api/tickets` | Create ticket (`status` always `Open`, `priority` defaults to `Medium`) |
| PATCH | `/api/tickets/:id` | Update `title`, `description`, `priority`, `assignedTo` only — `status` rejected with `400` |
| POST | `/api/tickets/:id/transitions` | Change `status` via state machine — body `{ "status": "..." }` |
| GET | `/api/tickets/:id/comments` | List comments (oldest first) |
| POST | `/api/tickets/:id/comments` | Add comment — body `{ "message": "..." }` |

List results are sorted by `updatedAt` descending. There is no pagination in Core.

### Acting user (writes)

| Header | Required | Default | Behavior |
|--------|----------|---------|----------|
| `X-User-Id` | No | `DEFAULT_USER_ID` (Alice) | Sets `createdBy` server-side on ticket/comment create; must reference an existing user |

GET requests do not require or use `X-User-Id`.

### Error responses

Failed requests return JSON:

```json
{
  "error": "Human-readable message",
  "details": [{ "field": "title", "message": "Required" }]
}
```

| HTTP status | Meaning |
|-------------|---------|
| `400` | Validation error, unknown field (e.g. `status` on PATCH), invalid FK |
| `404` | Ticket, user, or resource not found |
| `422` | Invalid status transition |
| `500` | Unexpected server error |

### Not implemented (Core)

Authentication, user CRUD, ticket delete, comment edit/delete, pagination.

## Seed data

After `npm run seed`:

| Entity | Count | Notes |
|--------|-------|-------|
| Users | 5 | Fixed UUIDs `…0001` (Alice) through `…0005` (Eve) |
| Tickets | 10 | At least one per status; all priorities |
| Comments | 1–3 per ticket | Varied authors |

## Documentation

- [project-context.md](project-context.md) — domain rules and requirements
- [acceptance-criteria.md](acceptance-criteria.md) — testable acceptance criteria
- [docs/design.md](docs/design.md) — technical design, API contract, ERD
- [docs/setup.md](docs/setup.md) — step-by-step local setup guide
- [docs/tasks.md](docs/tasks.md) — implementation tasks

## Default seeded users

| Name | ID |
|------|-----|
| Alice Admin | `00000000-0000-0000-0000-000000000001` |
| Bob Support | `00000000-0000-0000-0000-000000000002` |
| Carol Agent | `00000000-0000-0000-0000-000000000003` |
| Dave Engineer | `00000000-0000-0000-0000-000000000004` |
| Eve Manager | `00000000-0000-0000-0000-000000000005` |
