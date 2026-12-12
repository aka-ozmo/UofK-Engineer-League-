# University Engineering League

A complete Node.js, Express, SQLite and vanilla JavaScript football tournament platform.

## Run

```powershell
npm install
$env:ADMIN_PASSWORD = "choose-a-unique-password-of-at-least-12-characters"
npm run seed
Remove-Item Env:ADMIN_PASSWORD
npm start
```

Open http://localhost:3000

## Admin

- Login: http://localhost:3000/admin/login.html
- Username: `admin`
- Password: the value supplied as `ADMIN_PASSWORD` when seeding a fresh database

Never commit the password or expose it in frontend code. The current local database already has its own admin password; changing `ADMIN_PASSWORD` only affects a fresh database seed.

## Features

- Public home, groups, teams, players, team details, matches, standings, top scorers and about pages
- Exactly six fixed groups
- Automatically calculated standings and goal rankings
- Protected session-based admin dashboard
- Team, player, group, match, score, goal and Man of the Match management
- Logo and player photo uploads
- SQLite persistence and transaction-based match updates

## Structure

- `public/` — HTML, CSS, JavaScript and assets
- `server/routes/` — public, authentication and admin APIs
- `server/database/` — SQLite initialization and seed script
- `server/uploads/` — uploaded images
- `server/middleware/` — admin route protection
