import express from "express";
import {
  addBook,
  deleteBook,
  getAllBooks,
  getBookById,
  getBookStats,
  replaceBook,
  updateBook
} from "./books.js";

const ALLOWED_FIELDS = ["title", "author", "genre"];

function parseBookId(rawId) {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }

  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    return null;
  }

  return id;
}

function validateBookPayload(body, { requireAll }) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  const keys = Object.keys(body);
  const unsupportedKeys = keys.filter((key) => !ALLOWED_FIELDS.includes(key));

  if (unsupportedKeys.length > 0) {
    return {
      error: `Unsupported field(s): ${unsupportedKeys.join(", ")}. Only title, author, and genre are allowed.`
    };
  }

  if (requireAll) {
    const missingFields = ALLOWED_FIELDS.filter((field) => body[field] === undefined);
    if (missingFields.length > 0) {
      return {
        error: `Missing required field(s): ${missingFields.join(", ")}.`
      };
    }
  } else if (keys.length === 0) {
    return {
      error: "Provide at least one field to update: title, author, or genre."
    };
  }

  const cleaned = {};
  for (const field of keys) {
    const value = body[field];
    if (typeof value !== "string" || value.trim() === "") {
      return {
        error: `Field "${field}" must be a non-empty string.`
      };
    }
    cleaned[field] = value.trim();
  }

  return { data: cleaned };
}

function parseQueryFilter(value, fieldName) {
  if (value === undefined) {
    return { value: undefined };
  }
  if (typeof value !== "string" || value.trim() === "") {
    return { error: `${fieldName} filter cannot be empty.` };
  }
  return { value: value.trim() };
}

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/books", (req, res) => {
    const genreResult = parseQueryFilter(req.query.genre, "Genre");
    if (genreResult.error) {
      return res.status(400).json({ error: genreResult.error });
    }

    const authorResult = parseQueryFilter(req.query.author, "Author");
    if (authorResult.error) {
      return res.status(400).json({ error: authorResult.error });
    }

    return res.status(200).json(
      getAllBooks({
        genre: genreResult.value,
        author: authorResult.value
      })
    );
  });

  app.get("/books/stats", (req, res) => {
    return res.status(200).json(getBookStats());
  });

  app.get("/books/:id", (req, res) => {
    const id = parseBookId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "Invalid book ID. Must be a positive integer." });
    }

    const book = getBookById(id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(book);
  });

  app.post("/books", (req, res) => {
    const { error, data } = validateBookPayload(req.body, { requireAll: true });
    if (error) {
      return res.status(400).json({ error });
    }

    const newBook = addBook(data);
    return res.status(201).location(`/books/${newBook.id}`).json(newBook);
  });

  app.put("/books/:id", (req, res) => {
    const id = parseBookId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "Invalid book ID. Must be a positive integer." });
    }

    const { error, data } = validateBookPayload(req.body, { requireAll: true });
    if (error) {
      return res.status(400).json({ error });
    }

    const updatedBook = replaceBook(id, data);
    if (!updatedBook) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(updatedBook);
  });

  app.patch("/books/:id", (req, res) => {
    const id = parseBookId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "Invalid book ID. Must be a positive integer." });
    }

    const { error, data } = validateBookPayload(req.body, { requireAll: false });
    if (error) {
      return res.status(400).json({ error });
    }

    const updatedBook = updateBook(id, data);
    if (!updatedBook) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(updatedBook);
  });

  app.delete("/books/:id", (req, res) => {
    const id = parseBookId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "Invalid book ID. Must be a positive integer." });
    }

    const deleted = deleteBook(id);
    if (!deleted) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(204).send();
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON in request body." });
    }

    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
