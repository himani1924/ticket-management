# Implementation Tasks — Core

Work breakdown derived from [design.md](design.md). Each task includes testable acceptance criteria for verification.

**Related docs:** [design.md](design.md) · [acceptance-criteria.md](../acceptance-criteria.md) · [project-context.md](../project-context.md)

**Legend:** Status `Done` = implemented in repo · `Pending` = not yet verified or incomplete

---

## Summary

| Epic | Tasks | IDs |
|------|-------|-----|
| DB Migrations | 4 | TASK-DB-01 – TASK-DB-04 |
| Backend API | 12 | TASK-API-01 – TASK-API-12 |
| Frontend UI | 8 | TASK-FE-01 – TASK-FE-08 |
| Tests | 6 | TASK-TEST-01 – TASK-TEST-06 |
| Documentation | 4 | TASK-DOC-01 – TASK-DOC-04 |
| **Total** | **34** | |

---

## Suggested implementation order

1. **DB** — TASK-DB-01 → TASK-DB-04
2. **Backend foundation** — TASK-API-01 → TASK-API-05
3. **Backend routes** — TASK-API-06 → TASK-API-12
4. **Tests (backend)** — TASK-TEST-01 → TASK-TEST-05
5. **Frontend** — TASK-FE-01 → TASK-FE-08
6. **Tests (frontend)** — TASK-TEST-06
7. **Documentation** — TASK-DOC-01 → TASK-DOC-04

```mermaid
flowchart LR
    subgraph db [DB Migrations]
        TASK_DB_01 --> TASK_DB_02 --> TASK_DB_03 --> TASK_DB_04
    end
    subgraph api [Backend API]
        TASK_API_01 --> TASK_API_04
        TASK_API_02 --> TASK_API_06
        TASK_API_03 --> TASK_API_06
        TASK_API_05 --> TASK_API_10
        TASK_API_06 --> TASK_API_07 --> TASK_API_08 --> TASK_API_09 --> TASK_API_10
        TASK_API_08 --> TASK_API_11
    end
    db --> api
    api --> TASK_TEST_01
    api --> TASK_FE_01
```

---

## Epic 1 — DB Migrations

### TASK-DB-01: Initial schema migration

- **Epic:** DB Migrations
- **Deliverables:** `backend/migrations/1730000000000_initial-schema.js`
- **Depends on:** —
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a fresh PostgreSQL database, **when** `npm run migrate` is executed in `backend/`, **then** tables `users`, `tickets`, and `comments` are created with correct columns, foreign keys, and `pgcrypto` extension enabled.
  - **Given** the `tickets` table, **when** inspected, **then** `status` defaults to `Open` and `assigned_to` references `users` with `ON DELETE SET NULL`.
  - **Given** duplicate user emails, **when** a second insert is attempted, **then** the database rejects it (unique constraint).
- **Maps to:** AC-DB-01, AC-DM-08
- **Suggested test:** MANUAL, INT

---

### TASK-DB-02: Seed users with stable UUIDs

- **Epic:** DB Migrations
- **Deliverables:** `backend/seeds/run.js`
- **Depends on:** TASK-DB-01
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a migrated database, **when** `npm run seed` is executed, **then** exactly 3 users exist with fixed UUIDs ending in `…0001`, `…0002`, `…0003`.
  - **Given** seeded users, **when** their records are queried, **then** each has a unique `name` and `email`.
  - **Given** the running API, **when** a client attempts `POST /api/users`, **then** no user-creation endpoint exists.
- **Maps to:** AC-DB-02, AC-DM-02
- **Suggested test:** MANUAL, API

---

### TASK-DB-03: Seed tickets across all statuses

- **Epic:** DB Migrations
- **Deliverables:** `backend/seeds/run.js`
- **Depends on:** TASK-DB-02
- **Status:** Done
- **Acceptance criteria:**
  - **Given** seed data is loaded, **when** tickets are queried, **then** at least one ticket exists for each status: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.
  - **Given** seeded tickets, **when** inspected, **then** each has required fields: `title`, `description`, `priority`, `created_by`.
- **Maps to:** AC-DB-02, AC-DM-04
- **Suggested test:** MANUAL, INT

---

### TASK-DB-04: Seed comments and indexes

- **Epic:** DB Migrations
- **Deliverables:** `backend/migrations/1730000000000_initial-schema.js`, `backend/seeds/run.js`
- **Depends on:** TASK-DB-03
- **Status:** Done
- **Acceptance criteria:**
  - **Given** the migrated schema, **when** the database catalog is inspected, **then** an index exists on `tickets.status` and `comments.ticket_id`.
  - **Given** seed data is loaded, **when** comments are counted per ticket, **then** each seeded ticket has at least 2 comments.
  - **Given** tickets created via the API, **when** the backend process restarts, **then** those tickets remain retrievable.
- **Maps to:** AC-DB-02, AC-DB-03, AC-DB-04
- **Suggested test:** MANUAL, INT

---

## Epic 2 — Backend API

### TASK-API-01: Express app bootstrap

- **Epic:** Backend API
- **Deliverables:** `backend/src/app.js`, `backend/src/index.js`
- **Depends on:** —
- **Status:** Done
- **Acceptance criteria:**
  - **Given** the backend is started, **when** `GET /health` is called, **then** the response is `200` with `{ "status": "ok" }`.
  - **Given** the app configuration, **when** inspected, **then** CORS is enabled for `http://localhost:3000`, JSON body parsing is active, and routes are mounted under `/api`.
- **Maps to:** AC-API-21
- **Suggested test:** API

---

### TASK-API-02: DB pool and config

- **Epic:** Backend API
- **Deliverables:** `backend/src/db.js`, `backend/src/config.js`, `backend/.env.example`
- **Depends on:** TASK-DB-01
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `DATABASE_URL` is set, **when** the backend starts, **then** a `pg` connection pool is created and queries succeed.
  - **Given** tickets persisted via the API, **when** the backend restarts, **then** `GET /api/tickets/:id` still returns those tickets.
- **Maps to:** AC-DB-04
- **Suggested test:** INT

---

### TASK-API-03: Error handling middleware

- **Epic:** Backend API
- **Deliverables:** `backend/src/errors.js`, `backend/src/middleware/errorHandler.js`
- **Depends on:** TASK-API-01
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a request with missing required fields (e.g. empty `title`), **when** submitted to a write endpoint, **then** the API responds with `400` and a JSON body containing `error` and optional `details`.
  - **Given** any failed API request, **when** the error response is inspected, **then** the body always includes an `error` string.
- **Maps to:** AC-API-17, AC-API-21
- **Suggested test:** API

---

### TASK-API-04: Acting user middleware

- **Epic:** Backend API
- **Deliverables:** `backend/src/middleware/currentUser.js`
- **Depends on:** TASK-API-01, TASK-API-02
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a write request with `X-User-Id` set to a valid seeded user, **when** a ticket or comment is created, **then** `createdBy` matches the header value.
  - **Given** a write request with no `X-User-Id` header, **when** a ticket or comment is created, **then** `createdBy` defaults to `00000000-0000-0000-0000-000000000001`.
  - **Given** a write request with a non-existent `X-User-Id`, **when** processed, **then** the API responds with `404` and no record is created.
- **Maps to:** AC-API-14, AC-API-15, AC-API-16
- **Suggested test:** INT, API

---

### TASK-API-05: State machine module

- **Epic:** Backend API
- **Deliverables:** `backend/src/stateMachine.js`
- **Depends on:** —
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `canTransition(from, to)`, **when** called with each of the 5 allowed pairs, **then** it returns `true`.
  - **Given** `canTransition(from, to)`, **when** called with invalid pairs (e.g. `Open→Closed`, `Closed→Open`), **then** it returns `false`.
  - **Given** statuses `Closed` or `Cancelled`, **when** `getAllowedTransitions` is called, **then** it returns an empty array.
- **Maps to:** AC-SM-01 – AC-SM-09
- **Suggested test:** UNIT

---

### TASK-API-06: GET /api/users

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/users.js`, `backend/src/services/userService.js`
- **Depends on:** TASK-API-02, TASK-API-03, TASK-DB-02
- **Status:** Done
- **Acceptance criteria:**
  - **Given** seed data is loaded, **when** `GET /api/users` is called, **then** the response is `200` with an array of users each having `id`, `name`, and `email`.
  - **Given** the API route list, **when** inspected, **then** there is no `POST /api/users` endpoint.
- **Maps to:** AC-API-13, AC-DM-02, AC-NO-02
- **Suggested test:** API

---

### TASK-API-07: GET /api/tickets (list, search, filter)

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/tickets.js`, `backend/src/services/ticketService.js`
- **Depends on:** TASK-API-06
- **Status:** Done
- **Acceptance criteria:**
  - **Given** seeded tickets, **when** `GET /api/tickets` is called, **then** the response is `200` with tickets sorted by `updatedAt` descending.
  - **Given** tickets with distinct titles, **when** `GET /api/tickets?q=<keyword>` is called, **then** only tickets whose `title` or `description` contains the keyword (case-insensitive) are returned.
  - **Given** tickets in multiple statuses, **when** `GET /api/tickets?status=Open` is called, **then** every returned ticket has `status` equal to `Open`.
  - **Given** tickets in multiple statuses, **when** `GET /api/tickets?status=Open,In Progress` is called, **then** results include only those two statuses.
  - **Given** a keyword and status filter, **when** both query params are used, **then** results match both conditions (AND semantics).
- **Maps to:** AC-API-01 – AC-API-05
- **Suggested test:** INT

---

### TASK-API-08: GET /api/tickets/:id (detail)

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/tickets.js`, `backend/src/services/ticketService.js`
- **Depends on:** TASK-API-07
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a ticket with comments, **when** `GET /api/tickets/:id` is called, **then** the response is `200` and includes all ticket fields plus a `comments` array and `allowedTransitions`.
  - **Given** a non-existent ticket id, **when** `GET /api/tickets/:id` is called, **then** the API responds with `404`.
- **Maps to:** AC-API-06, AC-API-09, AC-DM-03
- **Suggested test:** API

---

### TASK-API-09: POST /api/tickets (create)

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/tickets.js`, `backend/src/services/ticketService.js`
- **Depends on:** TASK-API-04, TASK-API-08
- **Status:** Done
- **Acceptance criteria:**
  - **Given** valid `title` and `description` with `X-User-Id` set, **when** `POST /api/tickets` is called, **then** the response is `201` and the ticket has `status` `Open` and `createdBy` from the header.
  - **Given** a create request omitting `priority`, **when** `POST /api/tickets` succeeds, **then** `priority` is `Medium`.
  - **Given** `assignedTo: null`, **when** the request succeeds, **then** no validation error is returned.
- **Maps to:** AC-API-07, AC-DM-03, AC-DM-04, AC-DM-07, AC-DM-10
- **Suggested test:** INT

---

### TASK-API-10: PATCH /api/tickets/:id (field updates)

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/tickets.js`, `backend/src/services/ticketService.js`
- **Depends on:** TASK-API-05, TASK-API-09
- **Status:** Done
- **Acceptance criteria:**
  - **Given** valid partial fields, **when** `PATCH /api/tickets/:id` is called, **then** only provided fields and `updatedAt` change.
  - **Given** a request body that includes `status`, **when** `PATCH` is called, **then** the API responds with `400` and the database status is unchanged.
  - **Given** a ticket in a terminal state, **when** `PATCH` updates `title` without changing `status`, **then** the response is `200`.
- **Maps to:** AC-API-08, AC-SM-11, AC-SM-12
- **Suggested test:** INT

---

### TASK-API-10b: POST /api/tickets/:id/transitions (status changes)

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/tickets.js`, `backend/src/services/ticketService.js`, `backend/src/stateMachine.js`
- **Depends on:** TASK-API-05, TASK-API-09
- **Status:** Done
- **Acceptance criteria:**
  - **Given** each allowed transition (`Open→In Progress`, `Open→Cancelled`, `In Progress→Resolved`, `In Progress→Cancelled`, `Resolved→Closed`), **when** `POST .../transitions` sets `status`, **then** the response is `200` and status is updated.
  - **Given** an invalid transition (e.g. `Open→Closed`), **when** `POST .../transitions` is called, **then** the API responds with `422` and the database status is unchanged.
  - **Given** a ticket in `Closed` or `Cancelled`, **when** `POST .../transitions` attempts a status change, **then** the API responds with `422`.
  - **Given** an `Open` ticket, **when** `PATCH` updates `title` and then `POST .../transitions` sets `status` to `In Progress`, **then** both changes persist.
  - **Given** a successful transition, **when** the response is inspected, **then** it includes `allowedTransitions` for the new status.
- **Maps to:** AC-SM-01 – AC-SM-10, AC-API-20
- **Suggested test:** INT

---

### TASK-API-11: Comment routes

- **Epic:** Backend API
- **Deliverables:** `backend/src/routes/comments.js`, `backend/src/services/ticketService.js`
- **Depends on:** TASK-API-04, TASK-API-08
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a ticket with comments, **when** `GET /api/tickets/:id/comments` is called, **then** comments are returned ordered by `createdAt` ascending with `id`, `ticketId`, `message`, `createdBy`, `createdAt`.
  - **Given** a valid `message` and `X-User-Id`, **when** `POST /api/tickets/:id/comments` is called, **then** the response is `201` and `createdBy` is set server-side.
  - **Given** a ticket in `Closed` or `Cancelled`, **when** a comment is posted, **then** the response is `201`.
  - **Given** an existing comment, **when** `PATCH` or `DELETE` on a comment endpoint is attempted, **then** the route does not exist or returns `404`/`405`.
- **Maps to:** AC-API-10 – AC-API-12, AC-DM-05, AC-DM-06, AC-NO-04
- **Suggested test:** INT, API

---

### TASK-API-12: Validation and FK checks (Zod)

- **Epic:** Backend API
- **Deliverables:** `backend/src/services/ticketService.js`
- **Depends on:** TASK-API-03
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a request with invalid `priority` or `status` enum, **when** submitted, **then** the API responds with `400`.
  - **Given** `assignedTo` set to a non-existent user id, **when** submitted, **then** the API responds with `400` and a field error for `assignedTo`.
  - **Given** an empty `message` on comment create, **when** submitted, **then** the API responds with `400`.
- **Maps to:** AC-API-17 – AC-API-19, AC-DM-07, AC-DM-09
- **Suggested test:** API

---

## Epic 3 — Frontend UI

### TASK-FE-01: API client and env config

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/api/client.js`, `frontend/.env.example`, `frontend/src/constants.js`
- **Depends on:** TASK-API-01
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `REACT_APP_API_URL` is set, **when** the frontend makes API calls, **then** requests target that base URL.
  - **Given** a write request from the client, **when** sent, **then** the `X-User-Id` header is included from `localStorage`.
- **Maps to:** AC-FE-12
- **Suggested test:** MANUAL

---

### TASK-FE-02: App shell and routing

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/App.js`, `frontend/src/App.css`
- **Depends on:** TASK-FE-01
- **Status:** Done
- **Acceptance criteria:**
  - **Given** the app is running, **when** the user opens `/`, **then** the ticket list page renders inside a header with brand link.
  - **Given** the route configuration, **when** inspected, **then** routes exist for `/`, `/tickets/new`, `/tickets/:id`, and `/tickets/:id/edit`.
- **Maps to:** AC-FE-01
- **Suggested test:** UI

---

### TASK-FE-03: User picker

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/components/UserPicker.js`
- **Depends on:** TASK-FE-01, TASK-API-06
- **Status:** Done
- **Acceptance criteria:**
  - **Given** the app header, **when** the user selects a different seeded user, **then** subsequent writes use that user's id via `X-User-Id`.
  - **Given** a user selection, **when** the page is reloaded, **then** the same user remains selected (`localStorage`).
- **Maps to:** AC-FE-13
- **Suggested test:** UI

---

### TASK-FE-04: Ticket list with search and filter

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/pages/TicketListPage.js`, `frontend/src/components/TicketList.js`
- **Depends on:** TASK-FE-02, TASK-API-07
- **Status:** Done
- **Acceptance criteria:**
  - **Given** seeded data, **when** the user opens `/`, **then** a table shows title, priority, status, assignee, and updated date.
  - **Given** the search input, **when** the user types a term, **then** the list refreshes using the API `q` param.
  - **Given** the status dropdown, **when** the user selects a status, **then** the list refreshes using the API `status` param.
- **Maps to:** AC-FE-01, AC-FE-02, AC-FE-03
- **Suggested test:** UI

---

### TASK-FE-05: Create ticket page

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/pages/TicketCreatePage.js`, `frontend/src/components/TicketForm.js`
- **Depends on:** TASK-FE-04, TASK-API-09
- **Status:** Done
- **Acceptance criteria:**
  - **Given** the create ticket page, **when** the user submits valid title, description, priority, and assignee, **then** a new ticket is created and the user is navigated to the ticket detail page.
  - **Given** an API validation error, **when** create fails, **then** the error message is displayed on the form.
- **Maps to:** AC-FE-04, AC-FE-11
- **Suggested test:** UI

---

### TASK-FE-06: Edit ticket page

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/pages/TicketEditPage.js`, `frontend/src/components/TicketForm.js`
- **Depends on:** TASK-FE-05, TASK-API-10
- **Status:** Done
- **Acceptance criteria:**
  - **Given** an existing ticket, **when** the user edits and saves title, description, priority, or assignee, **then** the ticket detail page reflects the updated values.
  - **Given** an API error on save, **when** update fails, **then** the error is displayed on the form.
- **Maps to:** AC-FE-05, AC-FE-11
- **Suggested test:** UI

---

### TASK-FE-07: Ticket detail and status transitions

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/pages/TicketDetailPage.js`, `frontend/src/components/TicketDetail.js`
- **Depends on:** TASK-FE-04, TASK-API-08, TASK-API-10
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a ticket id, **when** the user opens `/tickets/:id`, **then** the page shows title, description, priority, status, assignee, creator, and timestamps.
  - **Given** a non-terminal ticket, **when** the detail page loads, **then** only legally allowed next statuses appear as transition buttons.
  - **Given** a ticket in `Closed` or `Cancelled`, **when** the detail page loads, **then** no transition buttons are shown.
  - **Given** an invalid transition attempted via API, **when** the user clicks a transition button that fails, **then** the API error is visible on the page.
- **Maps to:** AC-FE-06, AC-FE-07, AC-FE-08, AC-FE-11
- **Suggested test:** UI

---

### TASK-FE-08: Comment section

- **Epic:** Frontend UI
- **Deliverables:** `frontend/src/components/CommentSection.js`
- **Depends on:** TASK-FE-07, TASK-API-11
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a ticket detail page, **when** it loads, **then** existing comments are listed with author name and timestamp.
  - **Given** the comment form, **when** the user submits a non-empty message, **then** the comment appears in the thread without a full page reload.
  - **Given** an API error on comment post, **when** submit fails, **then** the error is displayed in the comment section.
- **Maps to:** AC-FE-09, AC-FE-10, AC-FE-11
- **Suggested test:** UI

---

## Epic 4 — Tests

### TASK-TEST-01: State machine unit tests

- **Epic:** Tests
- **Deliverables:** `backend/tests/stateMachine.test.js`
- **Depends on:** TASK-API-05
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `stateMachine.test.js`, **when** `npx jest tests/stateMachine.test.js` runs, **then** all 5 valid transition pairs pass.
  - **Given** the same test file, **when** run, **then** representative invalid pairs (e.g. `Open→Closed`, `Closed→Open`, `Cancelled→In Progress`) fail.
  - **Given** same-status input, **when** `canTransition` is called, **then** it returns `false` (not a valid transition).
- **Maps to:** AC-SM-01 – AC-SM-09
- **Suggested test:** UNIT

---

### TASK-TEST-02: Allowed transition integration tests

- **Epic:** Tests
- **Deliverables:** `backend/tests/tickets.integration.test.js`
- **Depends on:** TASK-API-10b, TASK-DB-04
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a test database with migrations and seeds, **when** `npm test` runs, **then** each of the 5 allowed transitions returns `200` via `POST /api/tickets/:id/transitions`.
- **Maps to:** AC-SM-01 – AC-SM-05
- **Suggested test:** INT
- **Setup:** `createdb ticket_management_test` · `NODE_ENV=test npm run migrate` · `NODE_ENV=test npm run seed`

---

### TASK-TEST-03: Invalid transition integration tests

- **Epic:** Tests
- **Deliverables:** `backend/tests/tickets.integration.test.js`
- **Depends on:** TASK-API-10b, TASK-DB-04
- **Status:** Done
- **Acceptance criteria:**
  - **Given** a ticket in `Open`, **when** `POST .../transitions` sets `status` to `Closed`, **then** response is `422` and status remains `Open`.
  - **Given** a ticket in `Closed`, **when** `POST .../transitions` sets `status` to `Open`, **then** response is `422`.
  - **Given** a ticket in `Cancelled`, **when** `POST .../transitions` sets `status` to `In Progress`, **then** response is `422`.
- **Maps to:** AC-SM-06 – AC-SM-08, AC-API-20
- **Suggested test:** INT

---

### TASK-TEST-04: Search and filter integration tests

- **Epic:** Tests
- **Deliverables:** `backend/tests/tickets.integration.test.js`
- **Depends on:** TASK-TEST-02
- **Status:** Pending verification
- **Acceptance criteria:**
  - **Given** a ticket with a unique title, **when** `GET /api/tickets?q=<keyword>` is called, **then** that ticket is in the results.
  - **Given** tickets with status `Open`, **when** `GET /api/tickets?status=Open` is called, **then** all results have `status` `Open`.
  - **Given** combined `q` and `status` params, **when** queried, **then** only tickets matching both are returned.
- **Maps to:** AC-API-02 – AC-API-05
- **Suggested test:** INT

---

### TASK-TEST-05: Comment and identity integration tests

- **Epic:** Tests
- **Deliverables:** `backend/tests/tickets.integration.test.js`
- **Depends on:** TASK-TEST-02
- **Status:** Pending verification
- **Acceptance criteria:**
  - **Given** a closed ticket, **when** `POST /api/tickets/:id/comments` is called, **then** response is `201`.
  - **Given** `X-User-Id` set to Bob's id, **when** a comment is created, **then** `createdBy` matches Bob's id.
- **Maps to:** AC-API-11, AC-API-12, AC-API-14
- **Suggested test:** INT

---

### TASK-TEST-06: Frontend smoke test

- **Epic:** Tests
- **Deliverables:** `frontend/src/App.test.js`
- **Depends on:** TASK-FE-02
- **Status:** Done
- **Acceptance criteria:**
  - **Given** the test runner, **when** `CI=true npm test` runs in `frontend/`, **then** the app renders the "Ticket Management" header without crashing.
- **Maps to:** AC-FE-01
- **Suggested test:** UI

---

## Epic 5 — Documentation

### TASK-DOC-01: Root README setup guide

- **Epic:** Documentation
- **Deliverables:** `README.md`
- **Depends on:** All implementation tasks
- **Status:** Done
- **Acceptance criteria:**
  - [ ] README lists prerequisites: Node.js, PostgreSQL, npm (AC-DOC-01)
  - [ ] README documents database creation and `DATABASE_URL` (AC-DOC-02)
  - [ ] README documents `npm run migrate` and `npm run seed` (AC-DOC-03)
  - [ ] README documents starting backend and frontend separately (AC-DOC-04)
  - [ ] README documents running tests including integration tests (AC-DOC-05)
  - [ ] README states ports `3001` (API) and `3000` (UI) with example URLs (AC-DOC-06)
- **Maps to:** AC-DOC-01 – AC-DOC-06
- **Suggested test:** MANUAL

---

### TASK-DOC-02: Design document

- **Epic:** Documentation
- **Deliverables:** `docs/design.md`
- **Depends on:** —
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `docs/design.md`, **when** reviewed, **then** it covers high-level architecture, database schema, and API routes per the Core design.
- **Maps to:** (reference document)
- **Suggested test:** MANUAL

---

### TASK-DOC-03: Acceptance criteria catalog

- **Epic:** Documentation
- **Deliverables:** `acceptance-criteria.md`
- **Depends on:** —
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `acceptance-criteria.md`, **when** reviewed, **then** it contains testable Given/When/Then criteria for all Core features with AC IDs traceable to requirements.
- **Maps to:** (reference document)
- **Suggested test:** MANUAL

---

### TASK-DOC-04: Environment examples

- **Epic:** Documentation
- **Deliverables:** `backend/.env.example`, `backend/.env.test`, `frontend/.env.example`
- **Depends on:** TASK-API-02, TASK-FE-01
- **Status:** Done
- **Acceptance criteria:**
  - **Given** `backend/.env.example`, **when** reviewed, **then** it documents `DATABASE_URL`, `PORT`, `DEFAULT_USER_ID`, and `CORS_ORIGIN`.
  - **Given** `frontend/.env.example`, **when** reviewed, **then** it documents `REACT_APP_API_URL`.
- **Maps to:** AC-DOC-02, AC-FE-12
- **Suggested test:** MANUAL

---

## Traceability matrix

| Task ID | Acceptance criteria IDs |
|---------|-------------------------|
| TASK-DB-01 | AC-DB-01, AC-DM-08 |
| TASK-DB-02 | AC-DB-02, AC-DM-02 |
| TASK-DB-03 | AC-DB-02, AC-DM-04 |
| TASK-DB-04 | AC-DB-02, AC-DB-03, AC-DB-04 |
| TASK-API-01 | AC-API-21 |
| TASK-API-02 | AC-DB-04 |
| TASK-API-03 | AC-API-17, AC-API-21 |
| TASK-API-04 | AC-API-14, AC-API-15, AC-API-16 |
| TASK-API-05 | AC-SM-01 – AC-SM-09 |
| TASK-API-06 | AC-API-13, AC-DM-02, AC-NO-02 |
| TASK-API-07 | AC-API-01 – AC-API-05 |
| TASK-API-08 | AC-API-06, AC-API-09, AC-DM-03 |
| TASK-API-09 | AC-API-07, AC-DM-03, AC-DM-04, AC-DM-07, AC-DM-10 |
| TASK-API-10 | AC-API-08, AC-SM-01 – AC-SM-11, AC-API-20 |
| TASK-API-11 | AC-API-10 – AC-API-12, AC-DM-05, AC-DM-06, AC-NO-04 |
| TASK-API-12 | AC-API-17 – AC-API-19, AC-DM-07, AC-DM-09 |
| TASK-FE-01 | AC-FE-12 |
| TASK-FE-02 | AC-FE-01 |
| TASK-FE-03 | AC-FE-13 |
| TASK-FE-04 | AC-FE-01, AC-FE-02, AC-FE-03 |
| TASK-FE-05 | AC-FE-04, AC-FE-11 |
| TASK-FE-06 | AC-FE-05, AC-FE-11 |
| TASK-FE-07 | AC-FE-06, AC-FE-07, AC-FE-08, AC-FE-11 |
| TASK-FE-08 | AC-FE-09, AC-FE-10, AC-FE-11 |
| TASK-TEST-01 | AC-SM-01 – AC-SM-09 |
| TASK-TEST-02 | AC-SM-01 – AC-SM-05 |
| TASK-TEST-03 | AC-SM-06 – AC-SM-08, AC-API-20 |
| TASK-TEST-04 | AC-API-02 – AC-API-05 |
| TASK-TEST-05 | AC-API-11, AC-API-12, AC-API-14 |
| TASK-TEST-06 | AC-FE-01 |
| TASK-DOC-01 | AC-DOC-01 – AC-DOC-06 |
| TASK-DOC-02 | (reference) |
| TASK-DOC-03 | (reference) |
| TASK-DOC-04 | AC-DOC-02, AC-FE-12 |

---

## Out-of-scope verification (no dedicated tasks)

These are verified via API tasks but listed for completeness:

| AC ID | Verified by |
|-------|-------------|
| AC-NO-01 | TASK-API-06, TASK-API-09 (no auth required) |
| AC-NO-02 | TASK-API-06 |
| AC-NO-03 | TASK-API-08 (no DELETE route) |
| AC-NO-04 | TASK-API-11 |
