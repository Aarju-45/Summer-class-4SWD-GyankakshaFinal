const { execute } = require("../database");
const slugify = (name) => String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function list() {
  return (await execute(`SELECT g.id, g.name, g.slug, COUNT(b.id) AS book_count
    FROM genres g LEFT JOIN books b ON b.genre_id = g.id
    GROUP BY g.id ORDER BY g.name`)).rows;
}
async function create(name) { const result = await execute("INSERT INTO genres (name, slug) VALUES (?, ?)", [name, slugify(name)]); return getById(Number(result.lastInsertRowid)); }
async function getById(id) { return (await execute("SELECT id, name, slug FROM genres WHERE id = ?", [id])).rows[0]; }
async function update(id, name) { const slug = slugify(name); await execute("UPDATE genres SET name=?, slug=? WHERE id=?", [name, slug, id]); await execute("UPDATE books SET genre=? WHERE genre_id=?", [slug, id]); return getById(id); }
async function remove(id) { const linked = Number((await execute("SELECT COUNT(*) AS count FROM books WHERE genre_id=?", [id])).rows[0].count); if (linked) throw new Error("This genre is linked to books and cannot be deleted."); return execute("DELETE FROM genres WHERE id=?", [id]); }
module.exports = { list, create, getById, update, remove, slugify };
