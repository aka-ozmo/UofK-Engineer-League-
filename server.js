const path = require('path');
const express = require('express');
const db = require('./server/database/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'server/uploads')));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./server/routes/auth'));
app.use('/api/public', require('./server/routes/public'));
app.use('/api/admin', require('./server/routes/admin'));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => {
    console.log(`Engineering League running at http://localhost:${PORT}`);
});
