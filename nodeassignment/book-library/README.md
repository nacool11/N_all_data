# Book Library

A simple book library app built with Node.js and Express. Users can add books,
mark them as read or unread, filter by status, search by title or author,
view details, and delete books. Data is stored in a local JSON file.

## Features

- Create, view, update status, and delete books
- Filter by read / unread (server-side, via API query)
- Search by title or author (UI)
- Input validation with clear error messages
- Airbnb-inspired responsive UI

## Tech stack

- Node.js, Express
- Vanilla HTML, CSS, JavaScript (no frontend frameworks)
- JSON file as the data store (`data/books.json`)

## Run locally

Prerequisite: Node.js (LTS) installed.

```bash
npm install
npm start
```

Then open http://localhost:3000

## Book properties

| Field       | Description                         |
| ----------- | ----------------------------------- |
| id          | Auto-generated number               |
| title       | Required                            |
| author      | Required                            |
| status      | `read` or `unread` (default unread) |
| description | Optional                            |
| date        | ISO date when the book was added    |

## API

| Method | Endpoint                 | Description                              |
| ------ | ------------------------ | ---------------------------------------- |
| POST   | `/api/books`             | Create a book                            |
| GET    | `/api/books`             | Get all books                            |
| GET    | `/api/books?status=read` | Filter by `read` or `unread`             |
| GET    | `/api/books/:id`         | Get a single book                        |
| PATCH  | `/api/books/:id/status`  | Update status, body: `{"status":"read"}` |
| DELETE | `/api/books/:id`         | Delete a book                            |

### Error responses

Errors are returned as JSON: `{ "error": "message" }`

- `400` invalid input (missing title/author, bad status, non-numeric id, malformed JSON)
- `404` book not found
- `500` unexpected server error

### Example

```bash
curl -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Dune","author":"Frank Herbert"}'
```

## Project structure

```
book-library/
├── server.js        Express server and API routes
├── package.json
├── data/books.json  JSON data store
└── public/          Frontend (index.html, style.css, app.js)
```
