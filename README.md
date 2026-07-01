# Ticket Management

Full-stack support ticket management system with React, Node.js/Express, and PostgreSQL.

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

API runs at **http://localhost:3001** (health: `GET /health`, API prefix: `/api`).

### 3. Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

UI runs at **http://localhost:3000**.

## Environment variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | API port | `3001` |
| `DATABASE_URL` | Postgres connection string | required |
| `DEFAULT_USER_ID` | Fallback acting user UUID | `00000000-0000-0000-0000-000000000001` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:3000` |

### Frontend (`frontend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend API base URL | `http://localhost:3001/api` |

## Scripts

### Backend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API with file watch |
| `npm start` | Start API |
| `npm run migrate` | Run database migrations |
| `npm run migrate:down` | Roll back last migration |
| `npm run seed` | Load seed users, tickets, comments |
| `npm test` | Run unit + integration tests |

### Frontend

| Command | Description |
|---------|-------------|
| `npm start` | Start dev server |
| `npm run build` | Production build |
| `npm test` | Run frontend tests |

## Running tests

Integration tests use a separate test database. Configure `backend/.env.test` (or set `DATABASE_URL` for test):

```bash
cd backend
cp .env.test .env.test.local   # optional overrides
createdb ticket_management_test
NODE_ENV=test npm run migrate
NODE_ENV=test npm run seed
npm test
```

State machine integration tests cover all 5 allowed transitions and representative invalid transitions. Search/filter behavior is also tested.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List seeded users |
| GET | `/api/tickets?q=&status=` | List tickets |
| GET | `/api/tickets/:id` | Ticket detail + comments |
| POST | `/api/tickets` | Create ticket |
| PATCH | `/api/tickets/:id` | Update ticket (status via state machine) |
| POST | `/api/tickets/:id/comments` | Add comment |

Write requests accept `X-User-Id` header for the acting user (UI user picker).

## Documentation

- [project-context.md](project-context.md) — domain rules and requirements
- [docs/design.md](docs/design.md) — technical design, API contract, ERD
- [docs/setup.md](docs/setup.md) — step-by-step local setup guide
- [docs/tasks.md](docs/tasks.md) — implementation tasks and acceptance criteria

## Default seeded users

| Name | ID |
|------|-----|
| Alice Admin | `00000000-0000-0000-0000-000000000001` |
| Bob Support | `00000000-0000-0000-0000-000000000002` |
| Carol Agent | `00000000-0000-0000-0000-000000000003` |
| Dave Engineer | `00000000-0000-0000-0000-000000000004` |
| Eve Manager | `00000000-0000-0000-0000-000000000005` |
