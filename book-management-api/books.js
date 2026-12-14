import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const booksFilePath = path.join(__dirname, "books.json");

let books = [];
let nextId = 1;

export async function loadBooks() {
  let rawData;

  try {
    rawData = await readFile(booksFilePath, "utf-8");
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`Startup error: Seed file not found at ${booksFilePath}`);
    }
    throw new Error(`Startup error: Could not read ${booksFilePath} (${error.message})`);
  }

  let parsedData;

  try {
    parsedData = JSON.parse(rawData);
  } catch {
    throw new Error(`Startup error: ${booksFilePath} contains invalid JSON.`);
  }

  if (!Array.isArray(parsedData)) {
    throw new Error(`Startup error: ${booksFilePath} must contain a JSON array of books.`);
  }

  books = parsedData.map((book, index) => {
    if (
      !book ||
      typeof book !== "object" ||
      !Number.isInteger(book.id) ||
      book.id < 1 ||
      typeof book.title !== "string" ||
      book.title.trim() === "" ||
      typeof book.author !== "string" ||
      book.author.trim() === "" ||
      typeof book.genre !== "string" ||
      book.genre.trim() === ""
    ) {
      throw new Error(`Startup error: Invalid book entry at index ${index} in ${booksFilePath}.`);
    }

    return {
      id: book.id,
      title: book.title.trim(),
      author: book.author.trim(),
      genre: book.genre.trim()
    };
  });

  nextId = books.length === 0 ? 1 : Math.max(...books.map((book) => book.id)) + 1;
}

export function getAllBooks({ genre, author } = {}) {
  return books.filter((book) => {
    const matchesGenre =
      genre === undefined || book.genre.toLowerCase() === genre.toLowerCase();
    const matchesAuthor =
      author === undefined || book.author.toLowerCase() === author.toLowerCase();
    return matchesGenre && matchesAuthor;
  });
}

export function getBookStats() {
  const byGenre = {};

  for (const book of books) {
    byGenre[book.genre] = (byGenre[book.genre] || 0) + 1;
  }

  return {
    totalBooks: books.length,
    byGenre
  };
}

export function getBookById(id) {
  return books.find((book) => book.id === id);
}

export function addBook({ title, author, genre }) {
  const newBook = {
    id: nextId++,
    title,
    author,
    genre
  };

  books.push(newBook);
  return newBook;
}

export function replaceBook(id, { title, author, genre }) {
  const book = getBookById(id);
  if (!book) {
    return null;
  }

  book.title = title;
  book.author = author;
  book.genre = genre;
  return book;
}

export function updateBook(id, updates) {
  const book = getBookById(id);
  if (!book) {
    return null;
  }

  if (updates.title !== undefined) book.title = updates.title;
  if (updates.author !== undefined) book.author = updates.author;
  if (updates.genre !== undefined) book.genre = updates.genre;
  return book;
}

export function deleteBook(id) {
  const index = books.findIndex((book) => book.id === id);
  if (index === -1) {
    return false;
  }

  books.splice(index, 1);
  return true;
}
