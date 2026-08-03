/* =========================================================
   GYAN KAKSHA — server.js
   A small Express server that reads/writes the SQLite database.
   Run with: npm start
   ========================================================= */

const express = require("express");
const cors = require("cors");
const db = require("./database"); // this also creates the table + seeds it

const app = express();
const PORT = 3000;

// cors() lets your frontend (opened via Live Server on a different
// port, like 5500) make requests to this server on port 3000.
app.use(cors());

// This lets Express understand JSON sent in a request body.
app.use(express.json());

/* ---------- GET /api/books — return every book ---------- */
app.get("/api/books", function (req, res) {
  const books = db.prepare("SELECT * FROM books ORDER BY id DESC").all();
  res.json(books);
});

/* ---------- POST /api/books — add a new book ---------- */
app.post("/api/books", function (req, res) {
  const { title, author, genre, stock, cover, description } = req.body;

  if (!title || !author || !genre || stock === undefined) {
    return res.status(400).json({ error: "Title, author, genre, and stock are required." });
  }

  const insertBook = db.prepare(`
    INSERT INTO books (title, author, genre, stock, cover, description)
    VALUES (@title, @author, @genre, @stock, @cover, @description)
  `);

  const result = insertBook.run({
    title: title,
    author: author,
    genre: genre,
    stock: stock,
    cover: cover || null,
    description: description || "",
  });

  const newBook = db.prepare("SELECT * FROM books WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(newBook);
});

app.listen(PORT, function () {
  console.log("Gyan Kaksha server running at http://localhost:" + PORT);
});