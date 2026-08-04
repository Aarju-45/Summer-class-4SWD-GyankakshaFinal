const { execute } = require("../database");

function publicUser(row) {
  return { id: Number(row.id), firstName: row.first_name, lastName: row.last_name, email: row.email, phone: row.phone, role: row.role };
}

async function requireUser(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ error: "Please log in first." });
    const row = (await execute("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?", [token])).rows[0];
    if (!row) return res.status(401).json({ error: "Your session has expired." });
    req.user = publicUser(row);
    req.token = token;
    next();
  } catch (error) { next(error); }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Administrator access is required." });
  next();
}

module.exports = { publicUser, requireUser, adminOnly };
