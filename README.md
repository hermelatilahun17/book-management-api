# Book Management API

## 1. About the Project

This project is a backend API for a small community library in Addis Ababa. It lets another program retrieve, search, add, replace, partially update, and delete book records over HTTP.

## 2. Features

- List all books or filter them by genre, ignoring letter case.
- Retrieve a book by its numeric ID.
- Create, replace, partially update, and delete books.
- Validate request bodies and return JSON errors for invalid requests and missing resources.
- Check whether the server is running with `/health`.
- Load the starting book data from `books.json`; changes made while running are held in memory.

## 3. Technologies Used

- JavaScript with Node.js 22.9 or later
- Express.js
- ES Modules (`import` and `export`)
- `node:fs/promises` for asynchronous seed-file reading
- `node:path` and `node:url` for resolving the seed file from the module location
- `process.env` for the server port
- npm for dependency and script management

## 4. How to Run

From this project directory, install the locked dependencies and start the API:

```sh
npm ci
npm start
```

The server uses port `3000` when `PORT` is not set. To configure the optional `.env` file, copy `.env.example` to `.env` and change its `PORT` value, for example:

```env
PORT=4000
```

The start and development scripts ask Node.js to load `.env` if it exists; the server also starts when the file is absent. `.env` is excluded by `.gitignore`. You can also set `PORT` in the shell environment before running the script.

## 5. API Routes

All request and response bodies use JSON. The examples below use the seed data in `books.json`.

| Method | Endpoint | Purpose | Successful response |
| --- | --- | --- | --- |
| GET | `/health` | Confirm that the server is running. | `200 OK` with `{"status":"ok"}` |
| GET | `/books` | Return all books. | `200 OK` with a JSON array |
| GET | `/books?genre=Fiction` | Return books with the requested genre, ignoring letter case. | `200 OK` with a JSON array, including `[]` when there are no matches |
| GET | `/books/:id` | Return one book by ID. | `200 OK` with a book object |
| POST | `/books` | Create a book. Requires `title`, `author`, and `genre`; the server assigns the ID. | `201 Created` with the new book and a `Location` header such as `/books/4` |
| PUT | `/books/:id` | Replace all editable fields. Requires `title`, `author`, and `genre`. | `200 OK` with the updated book |
| PATCH | `/books/:id` | Update one or more supplied editable fields. Requires at least one of `title`, `author`, or `genre`. | `200 OK` with the updated book |
| DELETE | `/books/:id` | Delete a book. | `204 No Content` with an empty body |

For POST, PUT, and PATCH, every supplied field must be a non-empty string. Values are trimmed before saving. Client-supplied `id` values and other unsupported fields are rejected. Invalid IDs, invalid bodies, empty genre filters, and malformed JSON return `400 Bad Request`. A missing book or route returns `404 Not Found`.

## 6. Example Requests and Responses

The examples use `curl` and assume the server is running at `http://localhost:3000`.

### Read books

```sh
curl http://localhost:3000/health
curl http://localhost:3000/books
curl "http://localhost:3000/books?genre=FICTION"
curl http://localhost:3000/books/1
```

The genre query returns the matching array without regard to capitalization. The first seed book is:

```json
{
  "id": 1,
  "title": "Things Fall Apart",
  "author": "Chinua Achebe",
  "genre": "Fiction"
}
```

### Create a book

```sh
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Things Fall Apart","author":"Chinua Achebe","genre":"Fiction"}'
```

The response is `201 Created`, includes `Location: /books/4`, and has this JSON body when run against the initial seed data:

```json
{
  "id": 4,
  "title": "Things Fall Apart",
  "author": "Chinua Achebe",
  "genre": "Fiction"
}
```

### Replace a book

```sh
curl -X PUT http://localhost:3000/books/4 \
  -H "Content-Type: application/json" \
  -d '{"title":"Verity","author":"collen hover","genre":"romance"}'
```

The response is `200 OK` and contains the replacement book:

```json
{
  "id": 4,
  "title": "Verity",
  "author": "collen hover",
  "genre": "romance"
}
```

### Partially update a book

```sh
curl -X PATCH http://localhost:3000/books/3 \
  -H "Content-Type: application/json" \
  -d '{"genre":"self help"}'
```

The response is `200 OK`. Only the supplied `genre` field is changed; the ID, title, and author remain as they were.

### Delete and confirm deletion

```sh
curl -i -X DELETE http://localhost:3000/books/4
curl -i http://localhost:3000/books/4
```

DELETE returns `204 No Content` with no response body. The following GET returns `404 Not Found` with `{"error":"Book not found"}`. Do not try to parse a JSON body from the 204 response.

### Bad request example

This POST is missing the required `genre` field and returns `400 Bad Request`:

```sh
curl -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Things Fall Apart","author":"Chinua Achebe"}'
```

```json
{
  "error": "Request body must include title, author, and genre; missing: genre"
}
```

### Not found example

```sh
curl http://localhost:3000/books/999
```

This returns `404 Not Found`:

```json
{
  "error": "Book not found"
}
```

## 7. Week 3 Concepts Demonstrated

- **Node.js versus browser JavaScript:** `server.js` runs in Node.js as a server process. It uses Node APIs such as `process.env` and file access; it does not use browser objects such as `window` or the DOM.
- **Asynchronous file operations and the event loop:** `books.js` reads `books.json` with `await readFile(...)` from `node:fs/promises` during startup. The asynchronous read avoids blocking the event loop while Node waits for file I/O.
- **ES Modules and module organization:** `server.js`, `app.js`, `books.js`, and `config.js` use named imports and exports with local `.js` extensions. `package.json` sets `"type": "module"`.
- **`process.env` and environment configuration:** `config.js` reads `process.env.PORT`, converts it to a number, validates its range, and defaults to port 3000 when it is absent. The npm scripts load an optional `.env` file.
- **npm and `package.json`:** `package.json` declares Express and the `start` and `dev` scripts; `package-lock.json` records the resolved dependency versions for `npm ci`.
- **Node.js built-in modules:** `books.js` uses `node:fs/promises`, `node:path`, and `node:url` to read and locate the seed file using the module location.
- **Express middleware and routing:** `app.js` configures JSON parsing middleware, defines each API route, and sends JSON errors without exposing error stacks to clients.
- **HTTP methods and resource-based API design:** `/books` and `/books/:id` use GET, POST, PUT, PATCH, and DELETE for their corresponding collection and individual-book operations. `/health` provides a simple health check.

## 8. Limitations

The seed data is loaded into an in-memory array when the server starts. API changes affect that array only, so they reset to the contents of `books.json` after a server restart. The project does not use a database, frontend, authentication, or deployment setup.

