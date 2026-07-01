# Design — Support Ticket Management (Core)

Technical design for the Core scope. Requirements: [project-context.md](../project-context.md) · Test cases: [acceptance-criteria.md](../acceptance-criteria.md).

---

## 1. High-Level Architecture

### 1.1 System overview

Three-tier application: React SPA → Express REST API → PostgreSQL. No authentication in Core; the acting user is selected in the UI and sent via `X-User-Id` on write requests.

```mermaid
flowchart TB
    subgraph client [Frontend — React SPA :3000]
        UI[Ticket List / Detail / Forms]
        Picker[User Picker]
        APIClient[api/client.js]
        UI --> APIClient
        Picker --> APIClient
    end

    subgraph server [Backend — Express :3001]
        Routes[Routes Layer]
        Middleware[CORS · JSON · currentUser · errorHandler]
        Services[Service Layer]
        SM[stateMachine.js]
        Routes --> Middleware
        Middleware --> Services
        Services --> SM
    end

    subgraph data [PostgreSQL]
        DB[(users · tickets · comments)]
    end

    APIClient -->|REST JSON /api| Routes
    Services -->|pg| DB
```

### 1.2 Layers and responsibilities

| Layer | Location | Responsibility |
|-------|----------|----------------|
| **Presentation** | `frontend/src/` | List/search/filter tickets, create/edit forms, detail view, status transitions (UI only shows valid next states), comment thread, error display |
| **API** | `backend/src/routes/` | HTTP routing, status codes, delegate to services |
| **Middleware** | `backend/src/middleware/` | CORS, JSON parsing, resolve acting user (`X-User-Id`), centralized error responses |
| **Business logic** | `backend/src/services/` | Validation (Zod), state machine checks, SQL queries, FK checks |
| **Domain rules** | `backend/src/stateMachine.js` | Single source of truth for allowed status transitions |
| **Persistence** | `backend/migrations/`, `backend/seeds/` | Schema versioning, seed users/tickets/comments |

### 1.3 Request flow (write example)

```mermaid
sequenceDiagram
    participant UI as React UI
    participant API as Express API
    participant MW as currentUser middleware
    participant SVC as ticketService
    participant SM as stateMachine
    participant DB as PostgreSQL

    UI->>API: POST /api/tickets/:id/transitions + X-User-Id
    API->>MW: resolve acting user
    MW->>SVC: transitionTicket(id, { status })
    SVC->>DB: SELECT existing ticket
    SVC->>SM: canTransition(from, to)
    alt invalid transition
        SM-->>SVC: false
        SVC-->>API: 422 InvalidTransitionError
    else valid transition
        SVC->>DB: UPDATE ticket status
        SVC-->>API: updated ticket + allowedTransitions
    end
    API-->>UI: JSON response
```

### 1.4 Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React (CRA), React Router v6 |
| Backend | Node.js, Express |
| Database | PostgreSQL 14+ |
| Migrations | node-pg-migrate |
| Query | pg (node-postgres) |
| Validation | Zod |
| Tests | Jest, Supertest |

### 1.5 Repository layout

```
ticket-management/
├── frontend/                 # React SPA
│   └── src/
│       ├── api/client.js     # HTTP client + X-User-Id
│       ├── components/       # UI building blocks
│       └── pages/            # Route-level views
├── backend/
│   ├── src/
│   │   ├── app.js            # Express app wiring
│   │   ├── routes/           # HTTP handlers
│   │   ├── services/         # Business logic
│   │   ├── middleware/       # Cross-cutting concerns
│   │   └── stateMachine.js   # Transition rules
│   ├── migrations/           # Schema versions
│   ├── seeds/                # Bootstrap data
│   └── tests/                # Unit + integration tests
├── project-context.md
├── acceptance-criteria.md
└── docs/design.md            # This file
```

### 1.6 Key design decisions

| Topic | Decision |
|-------|----------|
| Identity | `X-User-Id` header on writes; `createdBy` set server-side; UI user picker + `localStorage` |
| Status changes | `POST /api/tickets/:id/transitions` only; validated by `stateMachine.js`. `PATCH` rejects `status` (field updates only). |
| Search | Case-insensitive `ILIKE` on `title` and `description`; AND with `status` filter |
| Terminal states | `Closed`, `Cancelled` — no further status transitions; other fields still editable |
| Out of scope | Auth, user CRUD, ticket delete, comment edit/delete, pagination |

### 1.7 Ticket status state machine

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> InProgress: start work
    Open --> Cancelled: cancel
    InProgress --> Resolved: resolve
    InProgress --> Cancelled: cancel
    Resolved --> Closed: close
```

| From | To | Allowed |
|------|-----|---------|
| Open | In Progress | Yes |
| Open | Cancelled | Yes |
| In Progress | Resolved | Yes |
| In Progress | Cancelled | Yes |
| Resolved | Closed | Yes |
| All other pairs | — | **No** (HTTP 422) |

---

## 2. Database Schema

### 2.1 ERD

```mermaid
erDiagram
    users ||--o{ tickets : "created_by"
    users ||--o{ tickets : "assigned_to"
    users ||--o{ comments : "created_by"
    tickets ||--o{ comments : "has"

    users {
        uuid id PK
        varchar name
        varchar email UK
    }

    tickets {
        uuid id PK
        varchar title
        text description
        varchar priority
        varchar status
        uuid assigned_to FK
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    comments {
        uuid id PK
        uuid ticket_id FK
        text message
        uuid created_by FK
        timestamptz created_at
    }
```

### 2.2 Table: `users`

Seed-only in Core — no API insert/update/delete.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Stable UUIDs in seed data |
| `name` | `VARCHAR(255)` | NOT NULL | Display name |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | Used in assignee picker |

### 2.3 Table: `tickets`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `title` | `VARCHAR(255)` | NOT NULL | Searchable (`ILIKE`) |
| `description` | `TEXT` | NOT NULL | Searchable (`ILIKE`) |
| `priority` | `VARCHAR(20)` | NOT NULL | `Low`, `Medium`, `High` |
| `status` | `VARCHAR(20)` | NOT NULL, default `Open` | See state machine |
| `assigned_to` | `UUID` | FK → `users.id`, ON DELETE SET NULL | Nullable |
| `created_by` | `UUID` | NOT NULL, FK → `users.id`, ON DELETE RESTRICT | Set from `X-User-Id` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Updated on every PATCH |

**Status enum (application-level):** `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`

**Priority enum (application-level):** `Low`, `Medium`, `High` (default `Medium` on create)

### 2.4 Table: `comments`

Append-only in Core.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `ticket_id` | `UUID` | NOT NULL, FK → `tickets.id`, ON DELETE CASCADE | |
| `message` | `TEXT` | NOT NULL | |
| `created_by` | `UUID` | NOT NULL, FK → `users.id`, ON DELETE RESTRICT | Set from `X-User-Id` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |

### 2.5 Indexes

| Index | Table | Column(s) | Purpose |
|-------|-------|-----------|---------|
| PK | `users` | `id` | Primary key |
| UNIQUE | `users` | `email` | Uniqueness |
| PK | `tickets` | `id` | Primary key |
| `tickets_status_index` | `tickets` | `status` | Status filter queries |
| PK | `comments` | `id` | Primary key |
| `comments_ticket_id_index` | `comments` | `ticket_id` | Load comments by ticket |

Search uses runtime `ILIKE` on `tickets.title` and `tickets.description` (no full-text index in Core).

### 2.6 API ↔ DB column mapping

JSON responses use camelCase; database uses snake_case.

| API field | DB column |
|-----------|-----------|
| `assignedTo` | `assigned_to` |
| `createdBy` | `created_by` |
| `createdAt` | `created_at` |
| `updatedAt` | `updated_at` |
| `ticketId` | `ticket_id` |

### 2.7 Seed data (reference)

| Entity | Count | Notes |
|--------|-------|-------|
| Users | 5 | Fixed UUIDs `…0001` (Alice) through `…0005` (Eve) |
| Tickets | 10 | At least one per status; all priorities |
| Comments | 1–3 per ticket | Varied authors |

Migration file: `backend/migrations/1730000000000_initial-schema.js`  
Seed script: `backend/seeds/run.js`

---

## 3. API Routes

**Base URL:** `http://localhost:3001`  
**API prefix:** `/api`  
**Content-Type:** `application/json`

### 3.1 Route summary

| Method | Path | Auth / headers | Description |
|--------|------|----------------|-------------|
| `GET` | `/health` | — | Health check |
| `GET` | `/api/users` | — | List seeded users |
| `GET` | `/api/tickets` | — | List tickets (search + filter) |
| `GET` | `/api/tickets/:id` | — | Ticket detail + comments + `allowedTransitions` |
| `POST` | `/api/tickets` | `X-User-Id` optional | Create ticket |
| `PATCH` | `/api/tickets/:id` | `X-User-Id` optional | Update ticket fields (not status) |
| `POST` | `/api/tickets/:id/transitions` | `X-User-Id` optional | Change ticket status (state machine) |
| `GET` | `/api/tickets/:id/comments` | — | List comments for ticket |
| `POST` | `/api/tickets/:id/comments` | `X-User-Id` optional | Add comment |

**Not implemented (Core):** `DELETE`, `POST /api/users`, comment PATCH/DELETE.

### 3.2 Common conventions

**Acting user (writes only)**

| Header | Required | Default | Behavior |
|--------|----------|---------|----------|
| `X-User-Id` | No | `00000000-0000-0000-0000-000000000001` | Sets `createdBy` server-side; must reference existing user |

**Error response shape**

```json
{
  "error": "Human-readable message",
  "details": [{ "field": "title", "message": "Required" }]
}
```

| HTTP status | Meaning |
|-------------|---------|
| `400` | Validation error (Zod, FK, bad enum) |
| `404` | Ticket, user, or resource not found |
| `422` | Invalid status transition |
| `500` | Unexpected server error |

---

### 3.3 `GET /health`

| | |
|---|---|
| **Response** | `200` `{ "status": "ok" }` |

---

### 3.4 `GET /api/users`

List all seeded users for assignee picker and user selector.

| | |
|---|---|
| **Query params** | None |
| **Response** | `200` — array of `{ id, name, email }` |

---

### 3.5 `GET /api/tickets`

List tickets with optional search and status filter.

| Query param | Type | Description |
|-------------|------|-------------|
| `q` | string | Case-insensitive partial match on `title` OR `description` |
| `status` | string | Single status or comma-separated (e.g. `Open,In Progress`) |

| | |
|---|---|
| **Sort** | `updatedAt` descending |
| **Pagination** | None in Core |
| **Response** | `200` — array of ticket objects |

**Query approach (efficiency at current scale)**

| Filter | SQL | Index use |
|--------|-----|-----------|
| `status` | `t.status = ANY($1)` | Uses B-tree `tickets_status_index` when statuses are selective |
| `q` | `(title ILIKE $1 OR description ILIKE $1)` | Sequential scan on `tickets`; acceptable for seed-scale row counts |
| Combined | `WHERE (ILIKE …) AND (status = ANY(…))` | Status index may narrow rows before text match |

Implementation: [`backend/src/queries/ticketListQuery.js`](../backend/src/queries/ticketListQuery.js). User input is always bound as parameters. ILIKE wildcards (`%`, `_`) in `q` are escaped so searches are literal. Full-text search (`tsvector`/GIN) is not used in Core — add when ticket volume grows beyond thousands of rows.

**Examples**

```
GET /api/tickets
GET /api/tickets?q=password
GET /api/tickets?status=Open
GET /api/tickets?status=Open,In Progress
GET /api/tickets?q=dashboard&status=In Progress
```

**Ticket object (list item)**

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string",
  "priority": "Low | Medium | High",
  "status": "Open | In Progress | Resolved | Closed | Cancelled",
  "assignedTo": "uuid | null",
  "createdBy": "uuid",
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601",
  "assignedToUser": { "id": "uuid", "name": "string", "email": "string" },
  "createdByUser": { "id": "uuid", "name": "string", "email": "string" }
}
```

---

### 3.6 `GET /api/tickets/:id`

Ticket detail including nested comments and allowed next statuses.

| | |
|---|---|
| **Path params** | `id` — ticket UUID |
| **Response** | `200` — ticket object + `comments[]` + `allowedTransitions[]` |
| **Errors** | `404` if ticket not found |

**Additional fields on detail response**

```json
{
  "comments": [
    {
      "id": "uuid",
      "ticketId": "uuid",
      "message": "string",
      "createdBy": "uuid",
      "createdAt": "ISO-8601",
      "createdByUser": { "id": "uuid", "name": "string", "email": "string" }
    }
  ],
  "allowedTransitions": ["In Progress", "Cancelled"]
}
```

---

### 3.7 `POST /api/tickets`

Create a new ticket. Status is always `Open`; `createdBy` from `X-User-Id`.

**Request body**

```json
{
  "title": "string (required)",
  "description": "string (required)",
  "priority": "Low | Medium | High (optional, default Medium)",
  "assignedTo": "uuid | null (optional)"
}
```

| | |
|---|---|
| **Response** | `201` — created ticket object |
| **Errors** | `400` validation / invalid FK · `404` invalid `X-User-Id` |

---

### 3.8 `PATCH /api/tickets/:id`

Partial update of **non-status** fields. Non-status fields remain editable in terminal states (`Closed`, `Cancelled`). Sending `status` in the body is rejected with `400` (strict schema) — use the transitions endpoint instead.

**Request body** (at least one field required)

```json
{
  "title": "string (optional)",
  "description": "string (optional)",
  "priority": "Low | Medium | High (optional)",
  "assignedTo": "uuid | null (optional)"
}
```

| | |
|---|---|
| **Response** | `200` — updated ticket object |
| **Errors** | `400` validation / unknown fields (including `status`) · `404` not found |

---

### 3.9 `POST /api/tickets/:id/transitions`

Change ticket status. Validated by `stateMachine.js`. To update fields and status together, call `PATCH` then `POST .../transitions` (or the reverse).

**Request body**

```json
{
  "status": "Open | In Progress | Resolved | Closed | Cancelled (required)"
}
```

| | |
|---|---|
| **Response** | `200` — updated ticket + `allowedTransitions` |
| **Errors** | `400` invalid status enum · `404` not found · `422` invalid transition |

---

### 3.10 `GET /api/tickets/:id/comments`

List comments for a ticket, oldest first.

| | |
|---|---|
| **Response** | `200` — array of comment objects |
| **Errors** | `404` if ticket not found |

---

### 3.11 `POST /api/tickets/:id/comments`

Add a comment. Allowed on tickets in any status (including `Closed` / `Cancelled`).

**Request body**

```json
{
  "message": "string (required)"
}
```

| | |
|---|---|
| **Response** | `201` — created comment object |
| **Errors** | `400` empty message · `404` ticket or user not found |

---

## 4. Related documents

| Document | Purpose |
|----------|---------|
| [project-context.md](../project-context.md) | Domain rules, requirements, out-of-scope |
| [acceptance-criteria.md](../acceptance-criteria.md) | Testable criteria mapped to features |
| [tasks.md](tasks.md) | Implementation tasks with per-task acceptance criteria |
| [setup.md](setup.md) | Step-by-step local setup guide |
| [README.md](../README.md) | Local setup and run instructions |
