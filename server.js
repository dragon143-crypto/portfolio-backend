require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();

// ---------- Middleware ----------
app.use(cors({
  origin: "*", // change to your Netlify URL later for security
  methods: ["GET", "POST"]
}));

app.use(express.json({ limit: "10kb" }));

// ---------- MySQL Pool ----------
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// ---------- Health Check ----------
app.get("/", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).send("Backend running & DB connected");
  } catch (error) {
    res.status(500).send("Backend running but DB not connected");
  }
});

// ---------- Contact API ----------
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    // Basic validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: "All fields are required"
      });
    }

    if (name.length > 100 || email.length > 150) {
      return res.status(400).json({
        success: false,
        error: "Input too long"
      });
    }

    const sql = `
      INSERT INTO contact_messages (name, email, message)
      VALUES (?, ?, ?)
    `;

    await pool.execute(sql, [name.trim(), email.trim(), message.trim()]);

    return res.status(200).json({
      success: true,
      message: "Message stored successfully"
    });

  } catch (error) {
    console.error("API Error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Server error"
    });
  }
});

// ---------- Global Error Handler ----------
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err);
  res.status(500).json({ success: false, error: "Unexpected error" });
});

// ---------- Start Server ----------
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});