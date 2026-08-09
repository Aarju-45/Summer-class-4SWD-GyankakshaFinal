const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { execute } = require("../database");
const Book = require("../models/bookModel");

const uploadsDirectory = process.env.VERCEL
  ? path.join("/tmp", "uploads")
  : path.join(__dirname, "..", "..", "uploads");
try {
  fs.mkdirSync(uploadsDirectory, { recursive: true });
} catch (error) {
  console.error("Could not create uploads directory:", error.message);
}
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDirectory,
    filename: (req, file, done) =>
      done(
        null,
        `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${path.extname(file.originalname).toLowerCase()}`,
      ),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, done) =>
    done(
      /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)
        ? null
        : new Error("Unsupported image type."),
      true,
    ),
});

function bookPayload(body) {
  const title = String(body.title || "").trim(),
    authorName = String(body.author_name || body.author || "").trim(),
    genre = String(body.genre || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-"),
    stock = Number(body.stock);
  if (!title || !authorName || !genre || !Number.isInteger(stock) || stock < 0)
    throw new Error(
      "Title, author, genre, and a non-negative stock count are required.",
    );
  return {
    title,
    authorName,
    genre,
    stock,
    cover: String(body.cover || "").trim() || null,
    description: String(body.description || "").trim(),
  };
}
async function saveBook(data, id) {
  await execute("INSERT OR IGNORE INTO authors (name) VALUES (?)", [
    data.authorName,
  ]);
  await execute("INSERT OR IGNORE INTO genres (name,slug) VALUES (?,?)", [
    data.genre.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    data.genre,
  ]);
  const author = (
    await execute("SELECT id FROM authors WHERE name=?", [data.authorName])
  ).rows[0];
  const genre = (
    await execute("SELECT id FROM genres WHERE slug=?", [data.genre])
  ).rows[0];
  if (id && !data.cover) data.cover = (await Book.getById(id)).cover;
  const args = [
    data.title,
    data.authorName,
    data.genre,
    data.stock,
    data.cover,
    data.description,
    author.id,
    genre.id,
  ];
  const legacy = (await execute("PRAGMA table_info(books)")).rows.some(
    (column) => column.name === "author",
  );
  if (id) {
    await execute(
      `UPDATE books SET title=?,author_name=?,genre=?,stock=?,cover=?,description=?,author_id=?,genre_id=?${legacy ? ",author=?" : ""} WHERE id=?`,
      legacy ? [...args, data.authorName, id] : [...args, id],
    );
    return id;
  }
  const fields = legacy
    ? "title,author_name,genre,stock,cover,description,author_id,genre_id,author"
    : "title,author_name,genre,stock,cover,description,author_id,genre_id";
  const values = legacy ? [...args, data.authorName] : args;
  return Number(
    (
      await execute(
        `INSERT INTO books (${fields}) VALUES (${values.map(() => "?").join(",")})`,
        values,
      )
    ).lastInsertRowid,
  );
}
function uploadBookCover(req, res, next) {
  upload.single("coverFile")(req, res, (error) => {
    if (error)
      return res
        .status(400)
        .json({
          error:
            error.code === "LIMIT_FILE_SIZE"
              ? "Cover image must be 5 MB or smaller."
              : "Please upload a JPG, PNG, WebP, or GIF image.",
        });
    if (req.file) req.body.cover = `uploads/${req.file.filename}`;
    next();
  });
}
async function list(req, res) {
  res.json(await Book.list());
}
async function get(req, res) {
  const book = await Book.getById(req.params.id);
  book ? res.json(book) : res.status(404).json({ error: "Book not found." });
}
async function create(req, res) {
  try {
    const id = await saveBook(bookPayload(req.body));
    res.status(201).json(await Book.getById(id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}
async function update(req, res) {
  try {
    if (!(await Book.getById(req.params.id)))
      return res.status(404).json({ error: "Book not found." });
    await saveBook(bookPayload(req.body), Number(req.params.id));
    res.json(await Book.getById(req.params.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}
async function remove(req, res) {
  await execute("DELETE FROM books WHERE id=?", [req.params.id]);
  res.status(204).end();
}
async function borrow(req, res) {
  const book = await Book.getById(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found." });
  if (Number(book.stock) < 1)
    return res.status(400).json({ error: "This book is out of stock." });
  await execute("INSERT INTO loans (user_id,book_id) VALUES (?,?)", [
    req.user.id,
    book.id,
  ]);
  await execute("UPDATE books SET stock=stock-1 WHERE id=?", [book.id]);
  res.status(201).json({ message: "Book borrowed." });
}
module.exports = {
  uploadsDirectory,
  uploadBookCover,
  list,
  get,
  create,
  update,
  remove,
  borrow,
};
