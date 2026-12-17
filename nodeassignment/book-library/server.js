const { error } = require("console");
const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "data", "books.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
// helper - read and write json file

function readBooks() {
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(raw); //text to javascript array
}

function writeBooks(books) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(books, null, 2)); // array to text
}

// validation helper

const VALID_STATUSES = ["read", "unread"];
function normalize(text) {
  return String(text).trim().replace(/\+/g, " ").toLowerCase();
}
function isValidStatus(status) {
  return VALID_STATUSES.includes(status);
}
//create a book

app.post("/api/books", (req, res) => {
  const { title, author, description, status } = req.body;

  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "title is required" });
  }
  if (!author || typeof author !== "string" || !author.trim()) {
    return res.status(400).json({ error: "Author is required" });
  }
  if (status !== undefined && !isValidStatus(status)) {
    return res.status(400).json({ error: "status must be 'read'or 'unread'" });
  }

  const books = readBooks();
  const duplicate = books.some(
    (b) =>
      normalize(b.title) === normalize(title) &&
      normalize(b.author) === normalize(author),
  );
  if (duplicate) {
    return res
      .status(409)
      .json({ error: "this book is already in the library" });
  }
  const newBook = {
    id: books.length ? books[books.length - 1].id + 1 : 1,
    title: title.trim(),
    author: author.trim(),
    description: description ? String(description).trim() : "",
    status: status || "unread",
    date: new Date().toISOString(), // date at which the book was added
  };
  books.push(newBook);
  writeBooks(books);
  res.status(201).json(newBook); //201 created
});

//get all book
app.get("/api/books", (req, res) => {
  const { status, search } = req.query;
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 6 : Number(req.query.limit);

  if (!Number.isInteger(page) || page < 1) {
    return res
      .status(400)
      .json({ error: "page must be a positive whole number" });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res
      .status(400)
      .json({ error: "limit must be a whole number between 1 and 50" });
  }
  if (status !== undefined && !isValidStatus(status)) {
    return res
      .status(400)
      .json({ error: "Status filter must be 'read' or 'unread'" });
  }

  let books = readBooks();

  // 1. filter by status
  if (status !== undefined) {
    books = books.filter((b) => b.status === status);
  }

  // 2. search by title or author
  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    books = books.filter(
      (b) =>
        b.title.toLowerCase().includes(term) ||
        b.author.toLowerCase().includes(term),
    );
  }

  // 3. newest first
  books.sort((a, b) => new Date(b.date) - new Date(a.date));

  // 4. cut out the requested page
  const total = books.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  res.json({
    data: books.slice(start, start + limit),
    page,
    limit,
    total,
    totalPages,
  });
});

//get one book
app.get("/api/books/:id", (req, res) => {
  const id = Number(req.params.id); //url params are string so we convert them
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Book id must be a number" });
  }

  const book = readBooks().find((b) => b.id === id);

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }
  res.json(book);
});

// update book status

app.patch("/api/books/:id/status", (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "book id must be a number " });
  }
  if (!isValidStatus(status)) {
    return res.status(400).json({ error: "status must be read or unread" });
  }

  const books = readBooks();
  const book = books.find((b) => b.id === id);
  if (!book) {
    res.status(404).json({ error: "book not found" });
  }
  book.status = status;
  writeBooks(books);
  res.json(book);
});

//delete a book
app.delete("/api/books/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "book id must be a number" });
  }
  const books = readBooks();
  const index = books.findIndex((b) => b.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "book not found" });
  }
  const [deleted] = books.splice(index, 1);
  writeBooks(books);
  res.json({ message: "book deleted", book: deleted });
});

//error handling

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "invalid json in the request body" });
  }
  console.error(err);
  res.status(500).json({ error: "something went wrong on the server" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
