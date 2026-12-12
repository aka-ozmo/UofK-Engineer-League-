// Sign-in and sign-out happen in the browser with Firebase Authentication.
const express = require('express');
const requireAdmin = require('../middleware/auth');
const router = express.Router();

router.get('/me', requireAdmin, (req, res) => res.json(req.admin));

module.exports = router;
