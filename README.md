# Lab 8 - mini-Twitter REST API (Node.js + Express)

A small REST API for the mini-Twitter project, built with Express and stored entirely in
memory (plain JavaScript arrays and objects - no database).

## Requirements

- Node.js 18+ (developed on Node 26)
- npm

## Setup and run

```bash
npm install
npm start        # http://localhost:3000
# or: PORT=8080 npm start   (PowerShell: $env:PORT=8080; npm start)
```

`npm run dev` starts the server with `node --watch` for auto-reload.

## Tests

```bash
npm test
```

The suite uses the built-in `node:test` runner plus `supertest`, and covers every endpoint
(38 tests: success paths, 400 validation, 404 unknown resources, malformed JSON).

## Project structure

```
src/
  app.js                 Express app (middleware + routes, exported for tests)
  server.js              Entry point - listens on PORT or 3000
  store.js               In-memory data store (arrays/objects)
  validation.js          Id parsing, body validation, HttpError
  middleware/logger.js   Request logger (method, url, status, duration)
  middleware/errorHandler.js  Central error handler + 404 fallback
  routes/posts.js        All /posts routes
test/
  posts.test.js          node:test + supertest suite
```

## Data model

A post:

```json
{
  "id": 1,
  "author": "alice",
  "content": "Hello world",
  "likes": 0,
  "comments": [],
  "createdAt": "2026-12-15T16:46:02.786Z"
}
```

A comment: `{ "id": 1, "author": "bob", "content": "nice post", "createdAt": "..." }`.

`id`, `likes`, `comments` and `createdAt` are assigned by the server and cannot be set by
clients.

## Endpoints

| Method | Path                  | Description                          |
| ------ | --------------------- | ------------------------------------ |
| GET    | `/posts`              | List all posts                       |
| GET    | `/posts/:id`          | Get one post                         |
| POST   | `/posts`              | Create a post (`author`, `content`)   |
| PUT    | `/posts/:id`          | Update a post (`author`, `content`)   |
| PATCH  | `/posts/:id`          | Partially update a post              |
| DELETE | `/posts/:id`          | Delete a post (204)                  |
| GET    | `/posts/:id/comments` | List a post's comments               |
| POST   | `/posts/:id/comments` | Add a comment (`author`, `content`)   |
| POST   | `/posts/:id/like`     | Like a post (increments `likes`)      |
| GET    | `/health`             | Health check                         |

### Errors

| Status | When                                                              |
| ------ | ----------------------------------------------------------------- |
| 400    | Missing/blank required fields, non-numeric `:id`, malformed JSON   |
| 404    | Unknown post or route                                             |
| 500    | Unexpected server error (central error handler)                   |

Error body: `{ "error": "message", "details": ["optional", "validation", "list"] }`.

## curl examples

Create a post:

```bash
curl -X POST http://localhost:3000/posts \
  -H "Content-Type: application/json" \
  -d '{"author":"alice","content":"Hello world"}'
```

List posts:

```bash
curl http://localhost:3000/posts
```

Get one post:

```bash
curl http://localhost:3000/posts/1
```

Update a post (PATCH only content; PUT also accepts author):

```bash
curl -X PATCH http://localhost:3000/posts/1 \
  -H "Content-Type: application/json" \
  -d '{"content":"Edited content"}'

curl -X PUT http://localhost:3000/posts/1 \
  -H "Content-Type: application/json" \
  -d '{"author":"alice2","content":"Replaced"}'
```

Delete a post:

```bash
curl -X DELETE http://localhost:3000/posts/1
```

Comments:

```bash
curl http://localhost:3000/posts/1/comments

curl -X POST http://localhost:3000/posts/1/comments \
  -H "Content-Type: application/json" \
  -d '{"author":"bob","content":"nice post"}'
```

Like:

```bash
curl -X POST http://localhost:3000/posts/1/like
```

Validation example (400):

```bash
curl -X POST http://localhost:3000/posts \
  -H "Content-Type: application/json" \
  -d '{"author":"alice"}'
# {"error":"Invalid request body","details":["content is required"]}
```

## Notes

- Data lives in memory: restarting the server resets everything.
- No database, no secrets, no authentication (out of scope for this lab).
