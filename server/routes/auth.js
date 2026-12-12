const express = require('express');
const requireAdmin = require('../middleware/auth');
const router = express.Router();

// Firebase web API key. It identifies the project and is not a secret.
const FIREBASE_API_KEY = 'AIzaSyBWeY2JvEz_4xEozoeC_AQMYyg_PunWq04';
const SIGN_IN_URL = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`;

// Only these Firebase user IDs are administrators (comma-separated).
const adminUids = () => (process.env.ADMIN_UIDS || '').split(',').map(id => id.trim()).filter(Boolean);

router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
        const reply = await fetch(SIGN_IN_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, returnSecureToken: true })
        });
        const user = await reply.json();
        if (!reply.ok || !adminUids().includes(user.localId)) return res.status(401).json({ error: 'Invalid email or password' });
        req.session.regenerate(err => {
            if (err) return next(err);
            req.session.adminId = user.localId;
            req.session.username = user.email;
            res.json({ username: user.email });
        });
    } catch (e) { next(e); }
});
router.post('/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
router.get('/me', requireAdmin, (req, res) => res.json({ id: req.session.adminId, username: req.session.username }));

module.exports = router;
