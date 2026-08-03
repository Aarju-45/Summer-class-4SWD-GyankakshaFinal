require('dotenv').config();
const { createClient } = require('@libsql/client');

 
const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
 
async function get(sql, args = []) {
  const result = await db.execute({ sql, args });
  return result.rows[0];
}
 
async function all(sql, args = []) {
  const result = await db.execute({ sql, args });
  return result.rows;
}
 
async function init(params) {
  
}

// Create the "books" table if it doesn't exist yet.
db.exec(`
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    genre TEXT NOT NULL,
    stock INTEGER NOT NULL,
    cover TEXT,
    description TEXT
  )
`);

// Only add the starter books the FIRST time the table is empty,
// so we don't duplicate them every time the server restarts.
const bookCount = db.prepare("SELECT COUNT(*) AS count FROM books").get().count;

if (bookCount === 0) {
  const insertBook = db.prepare(`
    INSERT INTO books (title, author, genre, stock, cover, description)
    VALUES (@title, @author, @genre, @stock, @cover, @description)
  `);

  const starterBooks = [
    {
      title: "Muna Madan",
      author: "Laxmi Prasad Devkota",
      genre: "poetry",
      stock: 12,
      cover: "images/Muna_Madan.jpg",
      description:
        "A widely loved narrative poem following a Kathmandu trader's journey to Lhasa and the wife he leaves behind.",
    },
    {
      title: "Shirishko Phool",
      author: "Parijat",
      genre: "fiction",
      stock: 3,
      cover: "images/shireeshko-phool.jpg",
      description:
        "A disillusioned army officer and a restless young woman drift through loneliness and longing in postwar Kathmandu.",
    },
    {
      title: "Basain",
      author: "Lil Bahadur Chettri",
      genre: "fiction",
      stock: 8,
      cover: "images/Basain-book.jpg",
      description:
        "A hill village family struggles with debt and hardship, eventually forced to leave their home in search of a new life.",
    },
    {
      title: "Sumnima",
      author: "B.P. Koirala",
      genre: "fiction",
      stock: 2,
      cover: "images/Sumnima.jpg",
      description:
        "A Kirat woman and a Brahmin man fall in love across a divide between nature and scripture in the eastern hills.",
    },
    {
      title: "Karnali Blues",
      author: "Buddhisagar",
      genre: "fiction",
      stock: 6,
      cover: "images/Karnali Blues.jpg",
      description:
        "A father and son navigate love and distance in a village along the Karnali river, told through a boy's coming of age.",
    },
    {
      title: "Palpasa Cafe",
      author: "Narayan Wagle",
      genre: "war-fiction",
      stock: 0,
      cover: "images/palpasa_cafe.jpg",
      description:
        "An artist and a photographer's relationship unfolds against the backdrop of Nepal's civil conflict.",
    },
    {
      title: "Seto Dharti",
      author: "Amar Neupane",
      genre: "fiction",
      stock: 9,
      cover: "images/seto-dharti.jpg",
      description:
        "Follows a young widow's life inside a restrictive joint family in early twentieth-century Nepal.",
    },
    {
      title: "Radha",
      author: "Krishna Dharabasi",
      genre: "fiction",
      stock: 4,
      cover: "images/Radha.jpg",
      description:
        "Reimagines the story of Radha and Krishna through a woman's voice, exploring devotion, longing, and identity.",
    },
  ];

  starterBooks.forEach(function (book) {
    insertBook.run(book);
  });

  console.log(
    "Seeded the books table with " + starterBooks.length + " starter books.",
  );
}
console.log(`Database connected successfully(Turso)`);

async function run(sql, args = []) {
  const result = await db.execute({ sql, args });
  return {
    // Turso returns this as a BigInt — JSON.stringify cannot
    // serialize BigInt, so convert it to a plain Number here.
    lastInsertRowid: result.lastInsertRowid != null
      ? Number(result.lastInsertRowid) : null,
    changes: result.rowsAffected,
  };
}
module.exports = db;
