const { execute } = require("../database");

async function list() {
  return (await execute(`SELECT a.id, a.name, COUNT(b.id) AS book_count
    FROM authors a LEFT JOIN books b ON b.author_id = a.id
    GROUP BY a.id ORDER BY a.name`)).rows;
}
async function create(name) {
  const result = await execute("INSERT INTO authors (name) VALUES (?)", [name]);
  return getById(Number(result.lastInsertRowid));
}
async function getById(id) { return (await execute("SELECT id, name FROM authors WHERE id = ?", [id])).rows[0]; }
async function update(id, name) {
  await execute("UPDATE authors SET name = ? WHERE id = ?", [name, id]);
  await execute("UPDATE books SET author_name = ? WHERE author_id = ?", [name, id]);
  const legacy = (await execute("PRAGMA table_info(books)")).rows.some((column) => column.name === "author");
  if (legacy) await execute("UPDATE books SET author = ? WHERE author_id = ?", [name, id]);
  return getById(id);
}
async function remove(id) {
  const linked = Number((await execute("SELECT COUNT(*) AS count FROM books WHERE author_id = ?", [id])).rows[0].count);
  if (linked) throw new Error("This author is linked to books and cannot be deleted.");
  return execute("DELETE FROM authors WHERE id = ?", [id]);
}
module.exports = { list, create, getById, update, remove };
