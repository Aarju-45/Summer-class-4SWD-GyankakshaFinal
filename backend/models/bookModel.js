const { execute } = require("../database");

const fields = "id,title,author_name AS author,genre,stock,cover,description,author_id,genre_id";
async function list() { return (await execute(`SELECT ${fields} FROM books ORDER BY id DESC`)).rows; }
async function getById(id) { return (await execute(`SELECT ${fields} FROM books WHERE id=?`, [id])).rows[0]; }
module.exports = { list, getById };
