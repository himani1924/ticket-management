# Acceptance Criteria — Support Ticket Management (Core)

Testable acceptance criteria for Core features. One criterion per feature, derived from [project-context.md](project-context.md) and [docs/design.md](docs/design.md).

**Format:** Each criterion is verifiable via automated test (API/integration/unit) or documented manual check (UI/setup).

**Suggested test types:** `UNIT` · `API` · `INT` (integration) · `UI` · `MANUAL`

---

## Domain & Data Model

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-DM-01 | Persist core entities | **Given** a migrated database, **when** seed data is loaded, **then** `users`, `tickets`, and `comments` tables contain records with all required fields (`id`, entity-specific attributes, timestamps where defined). | INT |
| AC-DM-02 | Users are seed-only | **Given** the running API, **when** a client attempts to create a user via any HTTP endpoint, **then** no user-creation endpoint exists (only `GET /api/users` is available). | API |
| AC-DM-03 | Ticket field completeness | **Given** a created ticket, **when** it is fetched by id, **then** the response includes `id`, `title`, `description`, `priority`, `status`, `assignedTo`, `createdBy`, `createdAt`, and `updatedAt`. | API |
| AC-DM-04 | New ticket default status | **Given** a valid create-ticket request with no status field, **when** `POST /api/tickets` succeeds, **then** the returned ticket has `status` equal to `Open`. | API |
| AC-DM-05 | Comment field completeness | **Given** a comment on a ticket, **when** it is listed via `GET /api/tickets/:id/comments`, **then** each comment includes `id`, `ticketId`, `message`, `createdBy`, and `createdAt`. | API |
| AC-DM-06 | Comments are append-only | **Given** an existing comment, **when** a client attempts to update or delete it via the API, **then** no edit/delete comment endpoints exist and the comment remains unchanged. | API |
| AC-DM-07 | Nullable assignee | **Given** a create or update request with `assignedTo: null`, **when** the request succeeds, **then** the ticket’s `assignedTo` is `null` and no validation error is returned. | API |
| AC-DM-08 | Unique user email | **Given** seed or migration setup, **when** a second user is inserted with the same `email` as an existing user, **then** the database rejects the insert (unique constraint violation). | INT |
| AC-DM-09 | Priority enumeration | **Given** a ticket create/update request, **when** `priority` is not one of `Low`, `Medium`, or `High`, **then** the API responds with `400` and a validation error. | API |
| AC-DM-10 | Priority default on create | **Given** a create-ticket request that omits `priority`, **when** `POST /api/tickets` succeeds, **then** the ticket is stored with `priority` equal to `Medium`. | API |

---

## Ticket Status State Machine

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-SM-01 | Open → In Progress | **Given** a ticket in status `Open`, **when** `POST /api/tickets/:id/transitions` sets `status` to `In Progress`, **then** the response is `200` and the ticket status is `In Progress`. | INT |
| AC-SM-02 | Open → Cancelled | **Given** a ticket in status `Open`, **when** `POST /api/tickets/:id/transitions` sets `status` to `Cancelled`, **then** the response is `200` and the ticket status is `Cancelled`. | INT |
| AC-SM-03 | In Progress → Resolved | **Given** a ticket in status `In Progress`, **when** `POST /api/tickets/:id/transitions` sets `status` to `Resolved`, **then** the response is `200` and the ticket status is `Resolved`. | INT |
| AC-SM-04 | In Progress → Cancelled | **Given** a ticket in status `In Progress`, **when** `POST /api/tickets/:id/transitions` sets `status` to `Cancelled`, **then** the response is `200` and the ticket status is `Cancelled`. | INT |
| AC-SM-05 | Resolved → Closed | **Given** a ticket in status `Resolved`, **when** `POST /api/tickets/:id/transitions` sets `status` to `Closed`, **then** the response is `200` and the ticket status is `Closed`. | INT |
| AC-SM-06 | Reject invalid transitions | **Given** a ticket in any status, **when** `POST /api/tickets/:id/transitions` requests a transition not listed in AC-SM-01–AC-SM-05, **then** the API responds with `422`, returns a clear error message, and the ticket status in the database is unchanged. | INT |
| AC-SM-07 | Reject skipped transitions | **Given** a ticket in status `Open`, **when** `POST /api/tickets/:id/transitions` sets `status` to `Closed`, **then** the API responds with `422` and the status remains `Open`. | INT |
| AC-SM-08 | Terminal states are final | **Given** a ticket in status `Closed` or `Cancelled`, **when** `POST /api/tickets/:id/transitions` attempts any status change, **then** the API responds with `422` and the status is unchanged. | INT |
| AC-SM-09 | Backend-only enforcement | **Given** a direct API call (bypassing the UI) with an invalid transition, **when** the request is processed, **then** the backend rejects it per AC-SM-06 (UI hiding alone is not sufficient). | INT |
| AC-SM-10 | Combined field + status update | **Given** a ticket in status `Open`, **when** the client calls `PATCH /api/tickets/:id` to update `title` and then `POST /api/tickets/:id/transitions` to set `status` to `In Progress`, **then** both changes persist. | INT |
| AC-SM-11 | Edit fields in terminal state | **Given** a ticket in status `Closed` or `Cancelled`, **when** `PATCH /api/tickets/:id` updates `title`, `description`, `priority`, or `assignedTo` without changing `status`, **then** the response is `200` and the non-status fields are updated. | INT |
| AC-SM-12 | Status rejected on PATCH | **Given** an existing ticket, **when** `PATCH /api/tickets/:id` includes a `status` field, **then** the API responds with `400` (unknown field) and the ticket status is unchanged. | INT |

---

## Backend API — Tickets

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-API-01 | List tickets | **Given** seeded tickets exist, **when** `GET /api/tickets` is called, **then** the response is `200` with a JSON array of tickets sorted by `updatedAt` descending. | API |
| AC-API-02 | Keyword search | **Given** tickets with distinct titles/descriptions, **when** `GET /api/tickets?q=<keyword>` is called, **then** only tickets whose `title` or `description` contains the keyword (case-insensitive) are returned. | INT |
| AC-API-03 | Status filter (single) | **Given** tickets in multiple statuses, **when** `GET /api/tickets?status=Open` is called, **then** every returned ticket has `status` equal to `Open`. | INT |
| AC-API-04 | Status filter (multiple) | **Given** tickets in multiple statuses, **when** `GET /api/tickets?status=Open,In Progress` is called, **then** every returned ticket has `status` in `Open` or `In Progress`. | INT |
| AC-API-05 | Combined search and filter | **Given** tickets matching a keyword in some statuses but not others, **when** `GET /api/tickets?q=<keyword>&status=<status>` is called, **then** only tickets matching both the keyword and the status filter are returned. | INT |
| AC-API-06 | Ticket detail with comments | **Given** a ticket with comments, **when** `GET /api/tickets/:id` is called, **then** the response is `200` and includes the ticket fields plus a `comments` array. | API |
| AC-API-07 | Create ticket | **Given** valid `title`, `description`, and optional `priority`/`assignedTo`, **when** `POST /api/tickets` is called with `X-User-Id` set to a seeded user, **then** the response is `201` and the ticket is persisted with `createdBy` equal to that user. | INT |
| AC-API-08 | Update ticket | **Given** an existing ticket, **when** `PATCH /api/tickets/:id` sends valid partial fields, **then** the response is `200` and only the provided fields (and `updatedAt`) change. | API |
| AC-API-09 | Ticket not found | **Given** a non-existent ticket id, **when** `GET` or `PATCH /api/tickets/:id` is called, **then** the API responds with `404` and an error message. | API |

---

## Backend API — Comments

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-API-10 | List comments | **Given** a ticket with comments, **when** `GET /api/tickets/:id/comments` is called, **then** the response is `200` with comments ordered by `createdAt` ascending. | API |
| AC-API-11 | Add comment | **Given** a valid `message` and `X-User-Id` header, **when** `POST /api/tickets/:id/comments` is called, **then** the response is `201` and the comment is persisted with `createdBy` set server-side from the header. | INT |
| AC-API-12 | Comment on terminal ticket | **Given** a ticket in status `Closed` or `Cancelled`, **when** `POST /api/tickets/:id/comments` is called with a valid message, **then** the response is `201` and the comment is saved. | INT |

---

## Backend API — Users & Identity

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-API-13 | List seeded users | **Given** seed data is loaded, **when** `GET /api/users` is called, **then** the response is `200` with an array of users each having `id`, `name`, and `email`. | API |
| AC-API-14 | Acting user via header | **Given** a write request with `X-User-Id` set to a valid seeded user, **when** a ticket or comment is created, **then** `createdBy` on the persisted record matches the header value (not a client-supplied body field). | INT |
| AC-API-15 | Default acting user | **Given** a write request with no `X-User-Id` header, **when** a ticket or comment is created, **then** `createdBy` is set to the configured default seeded user id. | INT |
| AC-API-16 | Invalid acting user | **Given** a write request with `X-User-Id` set to a non-existent uuid, **when** the request is processed, **then** the API responds with `404` and no record is created. | API |

---

## Backend API — Validation & Errors

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-API-17 | Required field validation | **Given** a create or update request missing required fields (e.g. empty `title`), **when** the request is sent, **then** the API responds with `400` and a JSON body containing `error` and optional `details`. | API |
| AC-API-18 | Invalid enum validation | **Given** a request with an invalid `status` or `priority` value, **when** the request is sent, **then** the API responds with `400` and a validation error. | API |
| AC-API-19 | Invalid foreign key | **Given** a request with `assignedTo` set to a non-existent user id, **when** the request is sent, **then** the API responds with `400` and a field-level error for `assignedTo`. | API |
| AC-API-20 | Invalid transition error code | **Given** an invalid status transition, **when** `POST /api/tickets/:id/transitions` is called, **then** the API responds with `422` (not `400` or `500`). | INT |
| AC-API-21 | Consistent error shape | **Given** any failed API request (validation, not found, invalid transition), **when** the error response is inspected, **then** the body includes an `error` string and, for validation failures, a `details` array when applicable. | API |

---

## Frontend

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-FE-01 | Ticket list view | **Given** the app is running with seeded data, **when** the user opens `/`, **then** a table/list of tickets is displayed with title, priority, status, assignee, and updated date. | UI |
| AC-FE-02 | Keyword search (UI) | **Given** the ticket list page, **when** the user types a search term, **then** the list refreshes to show only tickets matching that term (via API `q` param). | UI |
| AC-FE-03 | Status filter (UI) | **Given** the ticket list page, **when** the user selects a status from the filter control, **then** the list refreshes to show only tickets in that status (via API `status` param). | UI |
| AC-FE-04 | Create ticket form | **Given** the user navigates to create ticket, **when** they submit valid title, description, priority, and assignee, **then** a new ticket is created and the user is taken to the ticket detail page. | UI |
| AC-FE-05 | Edit ticket form | **Given** an existing ticket, **when** the user opens edit and saves changes to title, description, priority, or assignee, **then** the ticket detail reflects the updated values. | UI |
| AC-FE-06 | Ticket detail view | **Given** a ticket id, **when** the user opens `/tickets/:id`, **then** the page shows title, description, priority, status, assignee, creator, and timestamps. | UI |
| AC-FE-07 | Valid transition actions only | **Given** a ticket detail page, **when** the ticket is in a non-terminal status, **then** only the legally allowed next statuses are shown as transition actions (per AC-SM-01–AC-SM-05). | UI |
| AC-FE-08 | No transitions on terminal tickets | **Given** a ticket in `Closed` or `Cancelled`, **when** the user views the detail page, **then** no status transition buttons are displayed. | UI |
| AC-FE-09 | Comment thread | **Given** a ticket detail page, **when** the page loads, **then** existing comments are listed with author name and timestamp. | UI |
| AC-FE-10 | Add comment (UI) | **Given** a ticket detail page, **when** the user submits a non-empty comment, **then** the comment appears in the thread without a full page reload. | UI |
| AC-FE-11 | Display API errors | **Given** an API validation or transition error, **when** the user triggers the failing action in the UI, **then** an error message from the API is visible on the page (not only in the console). | UI |
| AC-FE-12 | Configurable API URL | **Given** `REACT_APP_API_URL` is set to a custom backend base URL, **when** the frontend loads, **then** all API requests target that URL. | MANUAL |
| AC-FE-13 | User picker (acting user) | **Given** the app header, **when** the user selects a different seeded user, **then** subsequent writes use that user’s id (via `X-User-Id`) and the selection persists across page reloads (`localStorage`). | UI |

---

## Database & Bootstrap

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-DB-01 | Schema migrations | **Given** a fresh database, **when** `npm run migrate` is executed in `backend/`, **then** `users`, `tickets`, and `comments` tables are created with correct columns and foreign keys. | MANUAL |
| AC-DB-02 | Seed data | **Given** a migrated database, **when** `npm run seed` is executed, **then** multiple users, tickets in each status, and sample comments exist. | MANUAL |
| AC-DB-03 | Status index | **Given** the migrated schema, **when** the database catalog is inspected, **then** an index exists on `tickets.status`. | MANUAL |
| AC-DB-04 | Data survives restart | **Given** tickets created via the API, **when** the backend process is restarted, **then** previously created tickets are still retrievable via `GET /api/tickets/:id`. | INT |

---

## Documentation & Operability

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-DOC-01 | README prerequisites | **Given** the root `README.md`, **when** reviewed, **then** it lists prerequisites: Node.js, PostgreSQL, and npm. | MANUAL |
| AC-DOC-02 | README database setup | **Given** the root `README.md`, **when** reviewed, **then** it documents database creation and `DATABASE_URL` configuration. | MANUAL |
| AC-DOC-03 | README migrate & seed | **Given** the root `README.md`, **when** reviewed, **then** it documents how to run migrations and seed data. | MANUAL |
| AC-DOC-04 | README run instructions | **Given** the root `README.md`, **when** reviewed, **then** it documents how to start the backend and frontend separately. | MANUAL |
| AC-DOC-05 | README test instructions | **Given** the root `README.md`, **when** reviewed, **then** it documents how to run tests, including state machine integration tests. | MANUAL |
| AC-DOC-06 | README ports and URLs | **Given** the root `README.md`, **when** reviewed, **then** it states default ports (`3001` API, `3000` UI) and example URLs. | MANUAL |

---

## Explicit Non-Goals (Core)

These features are **out of scope**. Criteria verify absence, not implementation.

| ID | Feature | Acceptance criterion | Test |
|----|---------|---------------------|------|
| AC-NO-01 | No authentication | **Given** the API, **when** any endpoint is called without credentials, **then** ticket and comment operations succeed (no `401`/`403` from auth middleware). | API |
| AC-NO-02 | No user registration API | **Given** the API route list, **when** inspected, **then** there is no `POST /api/users` or equivalent user-creation endpoint. | API |
| AC-NO-03 | No ticket delete | **Given** an existing ticket, **when** a client attempts `DELETE /api/tickets/:id`, **then** the route does not exist or returns `404`/`405`, and the ticket remains in the database. | API |
| AC-NO-04 | No comment edit/delete | **Given** an existing comment, **when** a client attempts `PATCH` or `DELETE` on `/api/tickets/:id/comments/:commentId`, **then** the route does not exist or returns `404`/`405`. | API |

---

## Traceability

| Source requirement | Acceptance IDs |
|--------------------|----------------|
| FR-DM-01 – FR-DM-08 | AC-DM-01 – AC-DM-10 |
| FR-SM-01 – FR-SM-06 | AC-SM-01 – AC-SM-12 |
| FR-API-01 – FR-API-11 | AC-API-01 – AC-API-21 |
| FR-FE-01 – FR-FE-06 | AC-FE-01 – AC-FE-13 |
| FR-DB-01 – FR-DB-03 | AC-DB-01 – AC-DB-04 |
| FR-DOC-01 | AC-DOC-01 – AC-DOC-06 |
| Out of scope | AC-NO-01 – AC-NO-04 |

**Total Core criteria:** 59 testable acceptance criteria.
