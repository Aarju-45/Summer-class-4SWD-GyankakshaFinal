const bcrypt = require("bcrypt");
const { execute } = require("../database");

// Change these through environment variables before deploying.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@gyankaksha.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123";

async function seedAdmin() {
  const existing = (await execute("SELECT id FROM users WHERE email = ?", [ADMIN_EMAIL])).rows[0];
  if (existing) return;

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await execute(
    "INSERT INTO users (first_name, last_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, 'admin')",
    ["Library", "Admin", ADMIN_EMAIL, "", passwordHash],
  );
  console.log(`Seeded administrator account: ${ADMIN_EMAIL}`);
}

module.exports = { seedAdmin };
