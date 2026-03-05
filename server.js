const express = require('express');
const { engine } = require('express-handlebars');
const session = require('express-session');
const flash = require('connect-flash');
const { initDB } = require('./db/database');

const app = express();

app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
  helpers: {
    eq: (a, b) => a === b,
    firstChar: (str) => str ? str.charAt(0).toUpperCase() : '?',
  }
}));
app.set('view engine', 'hbs');
app.set('views', './views');

app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: 'gymforge-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));
app.use(flash());
app.use((req, res, next) => {
  res.locals.success = req.flash('success')[0];
  res.locals.error = req.flash('error')[0];
  res.locals.isAdmin = req.session.isAdmin;
  next();
});

app.use('/', require('./routes/index'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => {
  res.status(404).render('404', { layout: 'main', title: 'Page Not Found' });
});

const PORT = process.env.PORT || 3000;
initDB().then(() => {
  app.listen(PORT, () => console.log(`GymForge running on port ${PORT}`));
});

// Keep alive
setInterval(() => {
  const https = require('https');
  https.get('https://gym-landing.onrender.com', () => {}).on('error', () => {});
}, 14 * 60 * 1000);
