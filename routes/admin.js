const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { getDB, saveDB } = require('../db/database');

function requireAuth(req, res, next) {
  if (req.session.isAdmin) return next();
  res.redirect('/admin/login');
}

function cfg() {
  const rows = getDB().exec("SELECT key,value FROM settings");
  const c = {};
  if (rows[0]) rows[0].values.forEach(([k,v]) => c[k]=v);
  return c;
}

router.get('/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin/dashboard');
  res.render('admin/login', { layout: 'admin', title: 'Admin Login' });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const rows = getDB().exec(`SELECT * FROM users WHERE username='${username}'`);
  if (!rows[0]) { req.flash('error', 'Invalid credentials'); return res.redirect('/admin/login'); }
  const user = rows[0].values[0];
  if (!bcrypt.compareSync(password, user[2])) { req.flash('error', 'Invalid credentials'); return res.redirect('/admin/login'); }
  req.session.isAdmin = true;
  req.session.adminUser = username;
  res.redirect('/admin/dashboard');
});

router.post('/logout', (req, res) => { req.session.destroy(); res.redirect('/admin/login'); });

router.get('/dashboard', requireAuth, (req, res) => {
  const db = getDB();
  const total = db.exec("SELECT COUNT(*) FROM leads")[0].values[0][0];
  const newLeads = db.exec("SELECT COUNT(*) FROM leads WHERE status='new'")[0].values[0][0];
  const contacted = db.exec("SELECT COUNT(*) FROM leads WHERE status='contacted'")[0].values[0][0];
  const converted = db.exec("SELECT COUNT(*) FROM leads WHERE status='converted'")[0].values[0][0];
  const rows = db.exec("SELECT * FROM leads ORDER BY created_at DESC LIMIT 6");
  const recent = rows[0] ? rows[0].values.map(r => ({
    id:r[0],name:r[1],email:r[2],phone:r[3],program:r[4],message:r[5],status:r[6],created_at:r[7]
  })) : [];
  res.render('admin/dashboard', {
    layout:'admin', title:'Dashboard', active:'dashboard',
    stats: { total, newLeads, contacted, converted }, recent, cfg: cfg()
  });
});

router.get('/leads', requireAuth, (req, res) => {
  const rows = getDB().exec("SELECT * FROM leads ORDER BY created_at DESC");
  const leads = rows[0] ? rows[0].values.map(r => ({
    id:r[0],name:r[1],email:r[2],phone:r[3],program:r[4],message:r[5],status:r[6],created_at:r[7]
  })) : [];
  res.render('admin/leads', { layout:'admin', title:'Leads', active:'leads', leads });
});

router.post('/leads/:id/status', requireAuth, (req, res) => {
  getDB().run("UPDATE leads SET status=? WHERE id=?", [req.body.status, req.params.id]);
  saveDB();
  req.flash('success', 'Status updated!');
  res.redirect('/admin/leads');
});

router.post('/leads/:id/delete', requireAuth, (req, res) => {
  getDB().run("DELETE FROM leads WHERE id=?", [req.params.id]);
  saveDB();
  req.flash('success', 'Lead deleted.');
  res.redirect('/admin/leads');
});

router.get('/settings', requireAuth, (req, res) => {
  res.render('admin/settings', { layout:'admin', title:'Settings', active:'settings', cfg: cfg() });
});

router.post('/settings', requireAuth, (req, res) => {
  const db = getDB();
  Object.entries(req.body).forEach(([key, value]) => {
    const e = db.exec(`SELECT key FROM settings WHERE key='${key}'`);
    if (e[0]) db.run("UPDATE settings SET value=? WHERE key=?", [value, key]);
    else db.run("INSERT INTO settings (key,value) VALUES (?,?)", [key, value]);
  });
  saveDB();
  req.flash('success', 'Settings saved!');
  res.redirect('/admin/settings');
});

router.post('/settings/password', requireAuth, (req, res) => {
  const { current_password, new_password, confirm_password } = req.body;
  const db = getDB();
  const rows = db.exec(`SELECT * FROM users WHERE username='${req.session.adminUser}'`);
  const user = rows[0].values[0];
  if (!bcrypt.compareSync(current_password, user[2])) {
    req.flash('error', 'Wrong current password.');
    return res.redirect('/admin/settings');
  }
  if (new_password !== confirm_password) {
    req.flash('error', 'Passwords do not match.');
    return res.redirect('/admin/settings');
  }
  db.run("UPDATE users SET password=? WHERE username=?",
    [bcrypt.hashSync(new_password, 10), req.session.adminUser]);
  saveDB();
  req.flash('success', 'Password changed!');
  res.redirect('/admin/settings');
});

module.exports = router;
