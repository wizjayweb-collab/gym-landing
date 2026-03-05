const express = require('express');
const router = express.Router();
const { getDB, saveDB } = require('../db/database');

function cfg() {
  const rows = getDB().exec("SELECT key,value FROM settings");
  const c = {};
  if (rows[0]) rows[0].values.forEach(([k,v]) => c[k]=v);
  return c;
}

router.get('/', (req, res) => {
  res.render('home', { title: cfg().gym_name + ' — ' + cfg().tagline, cfg: cfg() });
});

router.post('/contact', (req, res) => {
  const { name, email, phone, program, message } = req.body;
  const db = getDB();
  if (!name || !email) {
    return res.render('home', { title: cfg().gym_name, cfg: cfg(), error: 'Name and email are required.' });
  }
  db.run("INSERT INTO leads (name,email,phone,program,message) VALUES (?,?,?,?,?)",
    [name, email, phone||'', program||'', message||'']);
  saveDB();
  res.render('home', {
    title: cfg().gym_name, cfg: cfg(),
    success: `Thanks ${name}! We'll contact you within 24 hours.`,
    scrollTo: 'contact'
  });
});

module.exports = router;
