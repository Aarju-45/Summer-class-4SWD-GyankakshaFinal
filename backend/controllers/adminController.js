const { execute } = require("../database");
const Author = require("../models/authorModel");
const Genre = require("../models/genreModel");
const { publicUser } = require("../middleware/authMiddleware");

async function listAuthors(req, res) { res.json(await Author.list()); }
async function createAuthor(req, res) { try { const name=String(req.body.name||"").trim(); if(!name) throw new Error("Author name is required."); res.status(201).json(await Author.create(name)); } catch(error) { res.status(error.message.includes("UNIQUE")?409:400).json({error:error.message.includes("UNIQUE")?"This author already exists.":error.message}); } }
async function updateAuthor(req, res) { try { const name=String(req.body.name||"").trim(); if(!name) throw new Error("Author name is required."); if(!await Author.getById(req.params.id)) return res.status(404).json({error:"Author not found."}); res.json(await Author.update(req.params.id,name)); } catch(error) { res.status(400).json({error:error.message}); } }
async function deleteAuthor(req, res) { try { await Author.remove(req.params.id); res.status(204).end(); } catch(error) { res.status(409).json({error:error.message}); } }
async function listGenres(req, res) { res.json(await Genre.list()); }
async function createGenre(req, res) { try { const name=String(req.body.name||"").trim(); if(!name) throw new Error("Genre name is required."); res.status(201).json(await Genre.create(name)); } catch(error) { res.status(error.message.includes("UNIQUE")?409:400).json({error:error.message.includes("UNIQUE")?"This genre already exists.":error.message}); } }
async function updateGenre(req, res) { try { const name=String(req.body.name||"").trim(); if(!name) throw new Error("Genre name is required."); if(!await Genre.getById(req.params.id)) return res.status(404).json({error:"Genre not found."}); res.json(await Genre.update(req.params.id,name)); } catch(error) { res.status(400).json({error:error.message}); } }
async function deleteGenre(req, res) { try { await Genre.remove(req.params.id); res.status(204).end(); } catch(error) { res.status(409).json({error:error.message}); } }
async function listUsers(req, res) { const users=(await execute("SELECT id,first_name,last_name,email,phone,role FROM users ORDER BY id DESC")).rows; res.json(users.map(publicUser)); }
module.exports = { listAuthors, createAuthor, updateAuthor, deleteAuthor, listGenres, createGenre, updateGenre, deleteGenre, listUsers };
