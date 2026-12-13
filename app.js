import express from "express";
import {
  createBook,
  deleteBook,
  getBookById,
  getBooks,
  patchBook,
  replaceBook,
} from "./books.js";

const editableFields = ["title", "author", "genre"];
export const app = express();

app.use(express.json());

function parseBookId(value) {
  if (!/^\d+$/.test(value)) return undefined;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function validateBookBody(body, { partial = false } = {}) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const keys = Object.keys(body);
  const unsupported = keys.filter((key) => !editableFields.includes(key));
  if (unsupported.length > 0) {
    return { error: `Unsupported field${unsupported.length === 1 ? "" : "s"}: ${unsupported.join(", ")}` };
  }

  if (partial && keys.length === 0) {
    return { error: "PATCH requires at least one of title, author, or genre" };
  }

  if (!partial) {
    const missing = editableFields.filter((field) => !Object.hasOwn(body, field));
    if (missing.length > 0) {
      return { error: `Request body must include title, author, and genre; missing: ${missing.join(", ")}` };
    }
  }

  const fields = {};
  for (const field of keys) {
    if (typeof body[field] !== "string" || body[field].trim() === "") {
      return { error: `${field} must be a non-empty string` };
    }
    fields[field] = body[field].trim();
  }

  return { fields };
}

function sendBookNotFound(res) {
  return res.status(404).json({ error: "Book not found" });
}

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/books", (req, res) => {
  const genre = req.query.genre;
  if (genre !== undefined && (typeof genre !== "string" || genre.trim() === "")) {
    return res.status(400).json({ error: "Genre filter must be a non-empty string" });
  }
  return res.status(200).json(getBooks(genre === undefined ? undefined : genre.trim()));
});

app.post("/books", (req, res) => {
  const result = validateBookBody(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  const book = createBook(result.fields);
  return res.location(`/books/${book.id}`).status(201).json(book);
});

app.get("/books/:id", (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === undefined) return res.status(400).json({ error: "Book ID must be a positive integer" });

  const book = getBookById(id);
  if (!book) return sendBookNotFound(res);
  return res.status(200).json(book);
});

app.put("/books/:id", (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === undefined) return res.status(400).json({ error: "Book ID must be a positive integer" });

  const result = validateBookBody(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  const book = replaceBook(id, result.fields);
  if (!book) return sendBookNotFound(res);
  return res.status(200).json(book);
});

app.patch("/books/:id", (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === undefined) return res.status(400).json({ error: "Book ID must be a positive integer" });

  const result = validateBookBody(req.body, { partial: true });
  if (result.error) return res.status(400).json({ error: result.error });

  const book = patchBook(id, result.fields);
  if (!book) return sendBookNotFound(res);
  return res.status(200).json(book);
});

app.delete("/books/:id", (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === undefined) return res.status(400).json({ error: "Book ID must be a positive integer" });
  if (!deleteBook(id)) return sendBookNotFound(res);
  return res.status(204).end();
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON request body" });
  }
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: "Invalid request" });
  }
  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
});


