const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');

let db;
const DB_PATH = path.join(__dirname, 'gym.db');

async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    db = new SQL.Database();
  }

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    program TEXT,
    message TEXT,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);

  // Default admin
  const exists = db.exec("SELECT id FROM users WHERE username='admin'");
  if (!exists[0]) {
    db.run("INSERT INTO users (username,password) VALUES (?,?)",
      ['admin', bcrypt.hashSync('admin123', 10)]);
  }

  // Default settings
  const defaults = [
    ['gym_name', 'GymForge'],
    ['tagline', 'Forge Your Best Self'],
    ['address', '123 Power Street, Lagos'],
    ['phone', '+234 800 000 0000'],
    ['email', 'info@gymforge.com'],
    ['hours', 'Mon-Sun: 5:00 AM - 11:00 PM'],
    ['hero_title', 'Forge Your Best Self'],
    ['hero_desc', 'World-class equipment, expert trainers and a community that pushes you further every day.'],
    ['facebook', '#'], ['instagram', '#'], ['twitter', '#'],
  ];
  defaults.forEach(([key, value]) => {
    const e = db.exec(`SELECT key FROM settings WHERE key='${key}'`);
    if (!e[0]) db.run("INSERT INTO settings (key,value) VALUES (?,?)", [key, value]);
  });

  saveDB();
  console.log('✅ Database ready');
}

function saveDB() {
  if (db) fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
}

function getDB() { return db; }
module.exports = { initDB, getDB, saveDB };
