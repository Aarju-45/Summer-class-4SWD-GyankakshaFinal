const path = require("path");
const express = require("express");
const cors = require("cors");
const { initDatabase } = require("./database");
const { seedAdmin } = require("./seeders/adminSeeder");
const authRoutes = require("./routes/authRoutes");
const bookRoutes = require("./routes/bookRoutes");
const adminRoutes = require("./routes/adminRoutes");
const loanRoutes = require("./routes/loanRoutes");
const { uploadsDirectory } = require("./controllers/bookController");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api", adminRoutes);
app.use("/api/loans", loanRoutes);
app.use(express.static(path.join(__dirname, "..", "frontend")));
app.use("/images", express.static(path.join(__dirname, "..", "images")));
app.use("/uploads", express.static(uploadsDirectory));

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

async function start() {
  await initDatabase();
  await seedAdmin();
  app.listen(PORT, () => console.log(`Gyan Kaksha running at http://localhost:${PORT}`));
}

start().catch((error) => { console.error(error); process.exit(1); });
