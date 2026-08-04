require("dotenv").config();
const path = require("path");
const { createClient } = require("@libsql/client");

// Use Turso when credentials are supplied; a local database keeps the project
// runnable for development without any extra setup.
const db = createClient({
  url: process.env.TURSO_DATABASE_URL || `file:${path.join(__dirname, "gyan-kaksha.db")}`,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function execute(sql, args = []) {
  return db.execute({ sql, args });
}

async function initDatabase() {
  await execute("PRAGMA foreign_keys = ON");

  await execute(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'reader' CHECK(role IN ('admin', 'reader')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS authors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS genres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author_name TEXT NOT NULL,
    genre TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
    cover TEXT,
    description TEXT,
    author_id INTEGER REFERENCES authors(id),
    genre_id INTEGER REFERENCES genres(id)
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    book_id INTEGER NOT NULL REFERENCES books(id),
    borrowed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    returned_at TEXT,
    UNIQUE(user_id, book_id, returned_at)
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);

  // Upgrade the original book schema in place when an older database exists.
  const columns = (await execute("PRAGMA table_info(books)")).rows.map((row) => row.name);
  const additions = [
    ["author_name", "TEXT"], ["author_id", "INTEGER"], ["genre_id", "INTEGER"]
  ];
  for (const [name, type] of additions) {
    if (!columns.includes(name)) await execute(`ALTER TABLE books ADD COLUMN ${name} ${type}`);
  }
  const refreshedColumns = (await execute("PRAGMA table_info(books)")).rows.map((row) => row.name);
  if (refreshedColumns.includes("author")) {
    await execute("UPDATE books SET author_name = author WHERE author_name IS NULL OR author_name = ''");
  }

  const starterBooks = [
    ["Muna Madan", "Laxmi Prasad Devkota", "poetry", 12, "images/Muna_Madan.jpg", "A widely loved narrative poem following a Kathmandu trader's journey to Lhasa and the wife he leaves behind."],
    ["Shirishko Phool", "Parijat", "fiction", 3, "images/shireeshko-phool.jpg", "A disillusioned army officer and a restless young woman drift through loneliness and longing in postwar Kathmandu."],
    ["Basain", "Lil Bahadur Chettri", "fiction", 8, "images/Basain-book.jpg", "A hill village family struggles with debt and hardship, eventually forced to leave their home in search of a new life."],
    ["Sumnima", "B.P. Koirala", "fiction", 2, "images/Sumnima.jpg", "A Kirat woman and a Brahmin man fall in love across a divide between nature and scripture in the eastern hills."],
    ["Karnali Blues", "Buddhisagar", "fiction", 6, "images/Karnali Blues.jpg", "A father and son navigate love and distance in a village along the Karnali river."],
    ["Palpasa Cafe", "Narayan Wagle", "war-fiction", 0, "images/palpasa_cafe.jpg", "An artist and a photographer's relationship unfolds against Nepal's civil conflict."],
    ["Seto Dharti", "Amar Neupane", "fiction", 9, "images/seto-dharti.jpg", "Follows a young widow's life inside a restrictive joint family."],
    ["Radha", "Krishna Dharabasi", "fiction", 4, "images/Radha.jpg", "Reimagines Radha and Krishna through a woman's voice."]
  ];
  const count = Number((await execute("SELECT COUNT(*) AS count FROM books")).rows[0].count);
  if (count === 0) {
    for (const book of starterBooks) await execute(
      "INSERT INTO books (title, author_name, genre, stock, cover, description) VALUES (?, ?, ?, ?, ?, ?)", book);
  }

  const books = (await execute("SELECT id, author_name, genre FROM books")).rows;
  for (const book of books) {
    if (!book.author_name || !book.genre) continue;
    await execute("INSERT OR IGNORE INTO authors (name) VALUES (?)", [book.author_name]);
    await execute("INSERT OR IGNORE INTO genres (name, slug) VALUES (?, ?)", [book.genre.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), book.genre]);
    const author = (await execute("SELECT id FROM authors WHERE name = ?", [book.author_name])).rows[0];
    const genre = (await execute("SELECT id FROM genres WHERE slug = ?", [book.genre])).rows[0];
    await execute("UPDATE books SET author_id = ?, genre_id = ? WHERE id = ?", [author.id, genre.id, book.id]);
  }
}

module.exports = { db, execute, initDatabase };
