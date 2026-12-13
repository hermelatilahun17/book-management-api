import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const seedFilePath = path.join(path.dirname(fileURLToPath(import.meta.url)), "books.json");
const editableFields = ["title", "author", "genre"];

let books = [];
let nextId = 1;
let initialized = false;

function validateSeedBooks(value) {
  if (!Array.isArray(value)) {
    throw new Error("The top-level JSON value must be an array.");
  }

  const seenIds = new Set();
  for (const [index, book] of value.entries()) {
    if (book === null || typeof book !== "object" || Array.isArray(book)) {
      throw new Error(`Book at index ${index} must be an object.`);
    }
    if (!Number.isSafeInteger(book.id) || book.id < 1 || seenIds.has(book.id)) {
      throw new Error(`Book at index ${index} must have a unique positive numeric id.`);
    }
    seenIds.add(book.id);
    for (const field of editableFields) {
      if (typeof book[field] !== "string" || book[field].trim() === "") {
        throw new Error(`Book at index ${index} must have a non-empty ${field}.`);
      }
    }
  }

  const maxId = value.reduce((max, book) => Math.max(max, book.id), 0);
  if (!Number.isSafeInteger(maxId + 1)) {
    throw new Error("There is no safe numeric ID available after the seed books.");
  }

  return { books: value, nextId: maxId + 1 };
}

export async function initializeBooks() {
  if (initialized) return;

  let source;
  try {
    source = await readFile(seedFilePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`Book seed file is missing: ${seedFilePath}`);
    }
    throw new Error(`Unable to read book seed file: ${error.message}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error(`Book seed file contains invalid JSON: ${seedFilePath}`);
  }

  try {
    const validated = validateSeedBooks(parsed);
    books = validated.books.map((book) => ({
      id: book.id,
      title: book.title.trim(),
      author: book.author.trim(),
      genre: book.genre.trim(),
    }));
    nextId = validated.nextId;
    initialized = true;
  } catch (error) {
    throw new Error(`Book seed file contains invalid book data: ${error.message}`);
  }
}

export function getBooks(genre) {
  if (genre === undefined) return books.map((book) => ({ ...book }));
  const normalizedGenre = genre.toLocaleLowerCase();
  return books
    .filter((book) => book.genre.toLocaleLowerCase() === normalizedGenre)
    .map((book) => ({ ...book }));
}

export function getBookById(id) {
  const book = books.find((item) => item.id === id);
  return book ? { ...book } : undefined;
}

export function createBook(fields) {
  const book = { id: nextId, ...fields };
  nextId += 1;
  books.push(book);
  return { ...book };
}

export function replaceBook(id, fields) {
  const index = books.findIndex((book) => book.id === id);
  if (index === -1) return undefined;
  books[index] = { id, ...fields };
  return { ...books[index] };
}

export function patchBook(id, fields) {
  const index = books.findIndex((book) => book.id === id);
  if (index === -1) return undefined;
  books[index] = { ...books[index], ...fields };
  return { ...books[index] };
}

export function deleteBook(id) {
  const index = books.findIndex((book) => book.id === id);
  if (index === -1) return false;
  books.splice(index, 1);
  return true;
}

