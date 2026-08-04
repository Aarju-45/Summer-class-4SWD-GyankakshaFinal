const crypto = require("crypto");
const bcrypt = require("bcrypt");
const { execute } = require("../database");
const { publicUser } = require("../middleware/authMiddleware");

async function register(req, res) {
  try {
    const { firstName, lastName, email, phone, password } = req.body;
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password || password.length < 6) return res.status(400).json({ error: "Please provide all fields and a password of at least 6 characters." });
    const passwordHash = await bcrypt.hash(password, 12);
    const role = Number((await execute("SELECT COUNT(*) AS count FROM users")).rows[0].count) === 0 ? "admin" : "reader";
    const result = await execute("INSERT INTO users (first_name,last_name,email,phone,password_hash,role) VALUES (?, ?, ?, ?, ?, ?)", [firstName.trim(), lastName.trim(), email.trim().toLowerCase(), String(phone || "").trim(), passwordHash, role]);
    const user = (await execute("SELECT * FROM users WHERE id=?", [Number(result.lastInsertRowid)])).rows[0];
    const token = crypto.randomBytes(32).toString("hex");
    await execute("INSERT INTO sessions (token,user_id) VALUES (?,?)", [token, user.id]);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (error) { res.status(error.message?.includes("UNIQUE") ? 409 : 500).json({ error: error.message?.includes("UNIQUE") ? "An account with that email already exists." : "Could not create account." }); }
}
async function login(req, res) {
  const row = (await execute("SELECT * FROM users WHERE email=?", [String(req.body.email || "").trim().toLowerCase()])).rows[0];
  if (!row || !(await bcrypt.compare(req.body.password || "", row.password_hash))) return res.status(401).json({ error: "Email or password is incorrect." });
  const token = crypto.randomBytes(32).toString("hex");
  await execute("INSERT INTO sessions (token,user_id) VALUES (?,?)", [token, row.id]);
  res.json({ token, user: publicUser(row) });
}
async function logout(req, res) { await execute("DELETE FROM sessions WHERE token=?", [req.token]); res.status(204).end(); }
function me(req, res) { res.json(req.user); }
module.exports = { register, login, logout, me };
