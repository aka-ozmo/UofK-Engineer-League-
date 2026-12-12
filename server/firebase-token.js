// Verifies Firebase ID tokens with Node's crypto module, following
// https://firebase.google.com/docs/auth/admin/verify-id-tokens
const crypto = require('crypto');

const PROJECT_ID = 'handasa-daouri';
const KEYS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const CLOCK_SKEW = 60; // seconds

let keys = {};
let keysExpireAt = 0;

async function publicKeys() {
    if (Date.now() < keysExpireAt) return keys;
    const reply = await fetch(KEYS_URL);
    if (!reply.ok) throw new Error('Could not load Firebase public keys');
    keys = await reply.json();
    const maxAge = /max-age=(\d+)/.exec(reply.headers.get('cache-control') || '');
    keysExpireAt = Date.now() + (maxAge ? Number(maxAge[1]) : 300) * 1000;
    return keys;
}

const decode = part => {
    try { return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) || {}; } catch (_) { return {}; }
};

// Returns the token's claims, or null if the token is not valid.
async function verifyIdToken(token) {
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    const header = decode(parts[0]);
    const claims = decode(parts[1]);
    if (header.alg !== 'RS256' || !header.kid) return null;

    const now = Math.floor(Date.now() / 1000);
    if (!(claims.exp > now)) return null;
    if (!(claims.iat <= now + CLOCK_SKEW) || !(claims.auth_time <= now + CLOCK_SKEW)) return null;
    if (claims.aud !== PROJECT_ID || claims.iss !== `https://securetoken.google.com/${PROJECT_ID}`) return null;
    if (typeof claims.sub !== 'string' || !claims.sub) return null;

    const all = await publicKeys();
    if (!Object.hasOwn(all, header.kid)) return null;
    const valid = crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), all[header.kid], Buffer.from(parts[2], 'base64url'));
    return valid ? claims : null;
}

module.exports = { verifyIdToken, PROJECT_ID };
