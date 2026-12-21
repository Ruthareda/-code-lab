# Campus Lost & Found API

## About the Project

A backend REST API built for a university campus in Addis Ababa so students and staff can report lost or found belongings, browse and search open reports, update report details, claim items without duplicate claims, and remove reports.

## Features

- Starts with 6 realistic lost and found campus reports in memory.
- Lists all reports (sorted newest first by `dateReported`), with optional filtering by `type` (`lost` / `found`), `status` (`open` / `claimed`), and `search` (case-insensitive match on `name` or `description`).
- Provides `GET /api/items/summary` with counts of `total`, `open`, `claimed`, `lost`, and `found` items.
- Creates new `"open"` reports with server-generated numeric IDs and `YYYY-MM-DD` dates.
- Updates allowed report fields via `PATCH /api/items/:id` while blocking direct `status` edits and protecting core fields of already-claimed items.
- Claims open items via `PATCH /api/items/:id/claim` and rejects repeat claims with `409 Conflict`.
- Protects `DELETE /api/items/:id` with a demonstration-only `DEMO_ROLE` guard (`403 Forbidden` when not `admin`).
- Assigns a unique `X-Request-Id` to every request, log line, and JSON error response.

## Technologies Used

- JavaScript (ES Modules, `"type": "module"`)
- Node.js 22.9 or later
- Express.js
- Built-in Node.js modules: `node:crypto`, `node:test`, `node:assert/strict`

## Project Structure

```text
campus-lost-found-api/
├── src/
│   ├── server.js
│   ├── app.js
│   ├── routes/
│   │   └── itemRoutes.js
│   ├── controllers/
│   │   └── itemController.js
│   ├── services/
│   │   └── itemService.js
│   └── middleware/
│       ├── requestLogger.js
│       ├── validateItem.js
│       ├── demoGuard.js
│       └── errorHandler.js
├── tests/
│   └── items.test.js
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
└── README.md
```

## Installation and How to Run

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Optionally create a `.env` file based on `.env.example`:
   ```env
   PORT=3000
   DEMO_ROLE=admin
   ```
3. Start the server:
   ```bash
   npm start
   ```
   (Use `npm run dev` during development for `--watch` mode.)
4. Run the automated test suite:
   ```bash
   npm test
   ```

## API Endpoints

| Method | Endpoint | Purpose | Success Status |
| --- | --- | --- | --- |
| `GET` | `/health` | Check server health | `200 OK` |
| `GET` | `/api/items` | List items (optional `type`, `status`, `search`) | `200 OK` |
| `GET` | `/api/items/summary` | Get counts of total, open, claimed, lost, and found items | `200 OK` |
| `GET` | `/api/items/:id` | Get a single item by ID | `200 OK` |
| `POST` | `/api/items` | Create a new open report (`Location` header set) | `201 Created` |
| `PATCH` | `/api/items/:id` | Update allowed fields (`name`, `description`, `location`, `type`, `category`) | `200 OK` |
| `PATCH` | `/api/items/:id/claim` | Claim an open item | `200 OK` |
| `DELETE` | `/api/items/:id` | Delete an item (requires `DEMO_ROLE=admin`) | `204 No Content` |

## Validation and Business Rules

- **Create (`POST /api/items`):** Requires non-empty `name`, `description`, `location`, and `type` (`"lost"` or `"found"`). Trims strings and sets `status: "open"`.
- **Update (`PATCH /api/items/:id`):** Requires at least one allowed field. Rejects direct `status` updates (`400`) and rejects changes to `name`, `type`, or `location` once an item is `"claimed"` (`409 Conflict`).
- **Claim (`PATCH /api/items/:id/claim`):** Only `"open"` items can be claimed; claiming an already-claimed item returns `409 Conflict` (`{ "error": "Item already claimed" }`).
- **Query Validation:** Unknown query parameters or invalid `type`/`status` values return `400 Bad Request`.
- **IDs & JSON:** Non-numeric or non-positive `:id` values and malformed JSON bodies return `400 Bad Request` without stack traces.

## Middleware and Request Lifecycle

Requests pass through `src/app.js` and `src/routes/itemRoutes.js` in this order:
1. `requestLogger` — attaches `req.requestId` and `X-Request-Id`, then logs `METHOD URL -> STATUS (duration)`.
2. `express.json()` — parses incoming JSON bodies before route handlers run.
3. Route-level middleware — `validateListQuery`, `validateItemId`, `validateCreateItem`, `validateUpdateItem`, and `demoGuard` (for `DELETE`).
4. `itemController` → `itemService` — handles HTTP request/response formatting and business rules.
5. `notFoundHandler` (`404`) → `errorHandler` (`(err, req, res, next)` for `400` JSON syntax errors, `AppError` statuses, and `500` unexpected errors).

## Testing Evidence (success + failure cases)

### Automated Test Suite (`npm test`)

All 8 test cases in `tests/items.test.js` cover:
1. `GET /api/items` — returns 6 items sorted newest first, filters by `type` + `status`, searches by keyword, and rejects invalid filter values (`400`).
2. `GET /api/items/summary` — returns `{ total, open, claimed, lost, found }`.
3. `GET /api/items/:id` — `200` for valid ID, `404` for missing ID, `400` for invalid ID (`/api/items/abc`).
4. `POST /api/items` — `201 Created` with `Location` header; `400` for empty `name` or malformed JSON.
5. `PATCH /api/items/:id` — `200 OK` on valid update, `400` when trying to set `status` directly, `409` when editing core fields of a claimed item.
6. `PATCH /api/items/:id/claim` — `200 OK` on first claim, `409 Conflict` on repeat claim.
7. `DELETE /api/items/:id` — `403 Forbidden` when `DEMO_ROLE=student`, `204 No Content` when `DEMO_ROLE=admin`, and `404` on subsequent `GET`.
8. Unknown route — `404 Not Found` JSON error.

### Sample `POST /api/items` Request & Response

Request:
```json
{
  "name": "Denim Jacket",
  "description": "Blue denim jacket with silver buttons",
  "location": "Sports Field",
  "type": "lost"
}
```

Response (`201 Created`):
```json
{
  "id": 7,
  "name": "Denim Jacket",
  "description": "Blue denim jacket with silver buttons",
  "location": "Sports Field",
  "type": "lost",
  "status": "open",
  "dateReported": "2026-12-21"
}
```

## Known Limitations (in-memory storage, demo guard)

- **In-memory storage:** Reports live only in an array inside `src/services/itemService.js` and reset to the 6 seed items whenever the server restarts.
- **Demo guard:** `demoGuard` checks a server-side `DEMO_ROLE` environment variable only to demonstrate middleware control flow; it is not real authentication or authorization.

remove 
