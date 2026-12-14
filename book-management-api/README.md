# Book Management API

## 1. About the Project

This is a backend REST API built for a small community library in Addis Ababa. Instead of tracking everything by hand, a librarian or client app can send HTTP requests to view all books, filter by genre, look up a single book, add new books, update details, and remove books.

## 2. Features

- Return all books or filter them by genre (`?genre=...`, ignoring letter case).
- Fetch a single book by its numeric ID.
- Add new books with server-generated IDs that keep increasing and are never reused after deletion.
- Replace all editable fields (`PUT`) or update just the fields provided (`PATCH`).
- Delete books with a `204 No Content` response and an empty body.
- Validate IDs, query parameters, JSON formatting, and request bodies, returning clean `400` and `404` JSON error messages.
- Provide a `GET /health` endpoint to check whether the server is up.

## 3. Technologies Used

- JavaScript (ES Modules)
- Node.js 22.9 or later
- Express.js
- Built-in Node.js modules: `node:fs/promises`, `node:path`, and `node:url`

## 4. How to Run

1. Install dependencies using the lockfile:
   ```bash
   npm ci
   ```
2. Start the server:
   ```bash
   npm start
   ```
   During development, you can also run `npm run dev` to watch for file changes.

### Optional `.env` Configuration

You do not need a `.env` file to run the server — if none is present, it defaults to port `3000`. If you want to change the port, create a `.env` file using `.env.example` as a guide:

```env
PORT=3000
```

Because `package.json` uses Node's `--env-file-if-exists=.env` flag, Node loads `.env` when it exists and starts normally without error when it does not.

## 5. API Routes

| Method | Endpoint | Purpose | Request Body | Success Status |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | Confirm the server is running | None | `200 OK` |
| `GET` | `/books` | Retrieve all books | None | `200 OK` |
| `GET` | `/books?genre=Fiction` | Filter books by genre (case-insensitive) | None | `200 OK` |
| `GET` | `/books?author=James%20Clear` | Filter books by author (can combine with `genre`) | None | `200 OK` |
| `GET` | `/books/stats` | Return total book count and counts per genre | None | `200 OK` |
| `GET` | `/books/:id` | Retrieve one book by ID | None | `200 OK` |
| `POST` | `/books` | Create a new book (returns `Location` header) | `{ title, author, genre }` | `201 Created` |
| `PUT` | `/books/:id` | Replace `title`, `author`, and `genre` | `{ title, author, genre }` | `200 OK` |
| `PATCH` | `/books/:id` | Update one or more of `title`, `author`, `genre` | Partial `{ title?, author?, genre? }` | `200 OK` |
| `DELETE` | `/books/:id` | Delete a book | None | `204 No Content` |

## 6. Example Requests and Responses

### `POST /books`

Request:
```json
{
  "title": "The Little Prince",
  "author": "Antoine de Saint-Exupery",
  "genre": "Fiction"
}
```

Response (`201 Created`, header `Location: /books/4`):
```json
{
  "id": 4,
  "title": "The Little Prince",
  "author": "Antoine de Saint-Exupery",
  "genre": "Fiction"
}
```

### `PUT /books/4`

Request:
```json
{
  "title": "The Little Prince (Illustrated Edition)",
  "author": "Antoine de Saint-Exupery",
  "genre": "Classic"
}
```

Response (`200 OK`):
```json
{
  "id": 4,
  "title": "The Little Prince (Illustrated Edition)",
  "author": "Antoine de Saint-Exupery",
  "genre": "Classic"
}
```

### `PATCH /books/4`

Request:
```json
{
  "genre": "Children's Fiction"
}
```

Response (`200 OK`):
```json
{
  "id": 4,
  "title": "The Little Prince (Illustrated Edition)",
  "author": "Antoine de Saint-Exupery",
  "genre": "Children's Fiction"
}
```

### `DELETE /books/4`

Response: `204 No Content` with an empty response body.

### `400 Bad Request` Example (`GET /books/abc`)

Response (`400 Bad Request`):
```json
{
  "error": "Invalid book ID. Must be a positive integer."
}
```

### `404 Not Found` Example (`GET /books/999`)

Response (`404 Not Found`):
```json
{
  "error": "Book not found"
}
```

## 7. Week 3 Concepts Demonstrated

- **Node.js vs. Browser JavaScript:** There is no DOM, `window`, or `document` here. Instead, `books.js` reads files from the local disk, `config.js` reads `process.env`, and `server.js` opens a port to listen for HTTP requests.
- **Asynchronous File Operations & the Event Loop:** In `books.js`, `loadBooks()` reads `books.json` with `await readFile(...)` from `node:fs/promises`, keeping startup file I/O non-blocking on the event loop.
- **ES Modules & Module Organization:** `package.json` sets `"type": "module"`, and `server.js`, `app.js`, `books.js`, and `config.js` connect using named `import`/`export` statements with `.js` extensions. Data logic, Express routes, configuration, and server startup stay separated.
- **`process.env` & Environment Configuration:** `config.js` reads `process.env.PORT`, falls back to `3000` when absent, and checks that the port is a valid integer between `1` and `65535`.
- **npm & `package.json`:** `package.json` defines `start` and `dev` scripts, declares `express` as a dependency, and works alongside `package-lock.json` for reproducible installs via `npm ci`.
- **Node.js Built-In Modules:** `books.js` uses `node:fs/promises` to read `books.json`, plus `node:path` and `node:url` (`fileURLToPath(import.meta.url)`) so the file path works even when the server is launched from another folder.
- **Express Middleware & Routing:** `app.js` uses `express.json()` to parse incoming JSON, route handlers for `/health` and `/books`, a `404` catch-all middleware for unknown routes, and a 4-parameter error middleware to return `400` on malformed JSON without exposing stack traces.
- **HTTP Methods & Resource-Based API Design:** Endpoints center on `/books` and `/books/:id`, mapping `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` to clear actions and status codes (`200`, `201` + `Location`, `204`, `400`, `404`).

## 8. Limitations

All book changes live only in the in-memory `books` array inside `books.js` while the server is running. There is no database, and `books.json` is only read once at startup, so any added, edited, or deleted books reset back to the original seed data whenever the server restarts.

## Optional Extra Challenges Implemented

- **Combined `author` and `genre` Filtering:** `GET /books?author=...` filters by author (case-insensitive) and works alongside `?genre=...`.
- **Book Statistics (`GET /books/stats`):** Defined before `/books/:id` in `app.js`, returning `{ totalBooks, byGenre }`.
- **Node.js `fetch()` Client (`client.js`):** Demonstrates creating, reading, updating (`PATCH`), deleting, and confirming `404` after deletion (`node client.js` while the server is running).
- **Automated API Tests (`tests/books.test.js`):** Uses Node's built-in `node:test` runner and a temporary server port (`listen(0)`). Run with `npm test`.
