# Project Context: Ticket Management

Authoritative reference for building and extending this application. When requirements conflict with other docs, this file wins.

## Overview

A full-stack ticket management app for creating, assigning, tracking, and commenting on support tickets. Users exist only as seeded reference data (no login). The backend enforces a strict ticket status state machine.

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React (Create React App scaffold)   |
| Backend  | Node.js + Express                   |
| Database | PostgreSQL                          |

## Repository Layout

```
ticket-management/
├── frontend/          # React SPA
├── backend/           # Express API + migrations + seeds + tests
├── README.md          # Setup and run instructions
└── project-context.md # This file
```

## Domain Entities

### User (seeded only)

Users are **not** created via the API. They are inserted by seed data and referenced by tickets and comments.

| Field     | Type     | Notes                          |
|-----------|----------|--------------------------------|
| id        | UUID/PK  |                                |
| name      | string   | Display name                   |
| email     | string   | Unique; used for assignment UI |

No authentication. The frontend may assume a fixed “current user” from seed data for `createdBy` until auth is added.

### Ticket

| Field       | Type        | Notes                                      |
|-------------|-------------|--------------------------------------------|
| id          | UUID/PK     |                                            |
| title       | string      | Required; searchable                       |
| description | text        | Required; searchable                       |
| priority    | enum        | e.g. `Low`, `Medium`, `High`               |
| status      | enum        | See state machine below                    |
| assignedTo  | FK → User   | Nullable                                   |
| createdBy   | FK → User   | Required                                   |
| createdAt   | timestamp   | Set on create                              |
| updatedAt   | timestamp   | Set on create/update                       |

**Status values:** `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`

New tickets default to `Open`.

### Comment

| Field     | Type      | Notes                    |
|-----------|-----------|--------------------------|
| id        | UUID/PK   |                          |
| ticketId  | FK → Ticket | Required               |
| message   | text      | Required                 |
| createdBy | FK → User | Required                 |
| createdAt | timestamp | Set on create            |

Comments are append-only (no edit/delete required unless added later).

## Ticket Status State Machine

Valid transitions only. **All other transitions must be rejected by the backend** (e.g. HTTP 400/422 with a clear error message).

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> InProgress: start work
    Open --> Cancelled: cancel
    InProgress --> Resolved: resolve
    InProgress --> Cancelled: cancel
    Resolved --> Closed: close
```

| From          | To            | Allowed |
|---------------|---------------|---------|
| Open          | In Progress   | Yes     |
| Open          | Cancelled     | Yes     |
| In Progress   | Resolved      | Yes     |
| In Progress   | Cancelled     | Yes     |
| Resolved      | Closed        | Yes     |
| *any other*   | *any other*   | **No**  |

**Terminal states:** `Closed` and `Cancelled` — no further transitions.

**Implementation notes:**

- Enforce transitions in a single place (e.g. service layer), not only in the UI.
- Integration tests must cover every allowed transition and representative invalid transitions.
- Direct status updates that skip the machine (e.g. `Open` → `Closed`) must fail.

## API Expectations

REST-style JSON API under a prefix such as `/api`. Suggested surface (adjust naming to match conventions):

### Tickets

- `GET /api/tickets` — list with **keyword search** and **status filter**
  - Query params: `q` (search title/description), `status` (single or comma-separated)
- `GET /api/tickets/:id` — detail including comments
- `POST /api/tickets` — create (`Open` by default)
- `PATCH /api/tickets/:id` — update title, description, priority, assignee (not status)
- `POST /api/tickets/:id/transitions` with `{ "status": "In Progress" }` — status changes via state machine

### Comments

- `GET /api/tickets/:id/comments`
- `POST /api/tickets/:id/comments`

### Users

- `GET /api/users` — list seeded users (for assignee dropdown)

### Cross-cutting

- **Input validation** on all write endpoints (body shape, enums, FK existence).
- **Consistent error handling**: validation errors, not found, invalid transition.
- **No auth middleware** for now; use seed user id from request body or a dev header if needed.

## Frontend Expectations

- Ticket list with keyword search and status filter (wired to API query params).
- Create/edit ticket form (title, description, priority, assignee).
- Ticket detail: status transitions (only valid next states), comment thread.
- Surface API validation and transition errors to the user.
- Configure API base URL via env (e.g. `REACT_APP_API_URL`).

## Database

- **Migrations** for schema (users, tickets, comments, indexes).
- **Seed data**: multiple users, sample tickets in various statuses, sample comments.
- Indexes on `tickets.status`, and full-text or `ILIKE` support for search fields as appropriate.

## Testing Requirements

| Area                         | Requirement                                      |
|------------------------------|--------------------------------------------------|
| State machine                | **Integration tests** (against API + DB)         |
| Allowed transitions          | Each of the 5 allowed paths succeeds             |
| Invalid transitions          | Representative cases return error, status unchanged |
| Search + filter              | Covered by API or integration tests (recommended) |

Unit tests for pure transition logic are encouraged but do not replace integration tests for the state machine.

## README Requirements

Root `README.md` must include:

1. Prerequisites (Node, PostgreSQL, npm)
2. Database creation and connection env vars
3. How to run migrations and seeds
4. How to start backend and frontend
5. How to run tests (especially state machine integration tests)
6. Default ports and example URLs

## Out of Scope (for now)

- Authentication and authorization
- User registration / profile management
- Role-based permissions
- Email notifications
- File attachments
- Audit log beyond `createdAt` / `updatedAt`

## Confirmed Decisions (Core)

See [docs/design.md](docs/design.md) for full technical design. Summary:

- **Identity:** `X-User-Id` header on writes; UI user picker backed by `localStorage`; `createdBy` set server-side.
- **Status API:** `POST /api/tickets/:id/transitions` for status changes; `PATCH /api/tickets/:id` for field edits only; field edits allowed in terminal states; status frozen in terminal states.
- **Priority:** `Low`, `Medium`, `High`; default `Medium`.
- **Search:** case-insensitive `ILIKE` on title + description; `status` comma-separated; AND semantics; sort `updatedAt DESC`.
- **Edge cases:** no delete; comments on any ticket; no pagination in Core.

## Conventions

- Prefer small, reviewable changes; match existing folder and naming patterns.
- Do not add dependencies unless clear need.
- Invalid state transitions are a **backend** concern; the UI may hide invalid actions but must not be the only enforcement.
