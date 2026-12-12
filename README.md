# University Engineering League

A complete Node.js, Express, SQLite and vanilla JavaScript football tournament platform.

## Run

```powershell
npm install
npm run seed
$env:ADMIN_UIDS = "firebase-user-uid-of-your-admin"
npm start
```

Open http://localhost:3000

## Admin

Firebase Authentication is the only sign-in method. Admins sign in at http://localhost:3000/admin/login.html

1. In the Firebase console (project `handasa-daouri`), open Authentication and enable Email/Password.
2. Add the admin user and copy its User UID.
3. Set `ADMIN_UIDS` to that UID before starting the server. Separate several UIDs with commas.

The browser sends a Firebase ID token with each admin request, and the server verifies it and checks the UID. Only listed UIDs can use the admin panel. Removing or disabling a user takes effect on the server within an hour, or at once if you remove the UID from `ADMIN_UIDS` and restart. Never commit passwords.

## Features

- Public home, groups, teams, players, team details, matches, standings, top scorers and about pages
- Exactly six fixed groups
- Automatically calculated standings and goal rankings
- Admin dashboard protected by Firebase Authentication
- Team, player, group, match, score, goal and Man of the Match management
- Logo and player photo uploads
- SQLite persistence and transaction-based match updates

## Structure

- `public/` — HTML, CSS, JavaScript and assets
- `server/routes/` — public, authentication and admin APIs
- `server/database/` — SQLite initialization and seed script
- `server/uploads/` — uploaded images
- `server/middleware/` — admin route protection
