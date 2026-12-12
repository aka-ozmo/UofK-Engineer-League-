const { verifyIdToken } = require('../firebase-token');

// Only these Firebase user IDs are administrators (comma-separated).
const adminUids = () => (process.env.ADMIN_UIDS || '').split(',').map(id => id.trim()).filter(Boolean);

module.exports = async function requireAdmin(req, res, next) {
    try {
        const [scheme, token] = (req.headers.authorization || '').split(' ');
        const claims = scheme === 'Bearer' && token ? await verifyIdToken(token) : null;
        if (!claims) return res.status(401).json({ error: 'Administrator authentication required' });
        if (!adminUids().includes(claims.sub)) return res.status(403).json({ error: 'This account is not an administrator' });
        req.admin = { uid: claims.sub, email: claims.email };
        next();
    } catch (e) { next(e); }
};
