# University Engineering League

A football tournament site in plain HTML, CSS and JavaScript. It runs on GitHub Pages, with data in Cloud Firestore and admin sign-in through Firebase Authentication. There is no server to run.

## Setup (once)

In the [Firebase console](https://console.firebase.google.com), project `handasa-daouri`:

1. **Authentication**: enable Email/Password, add your admin user and copy its User UID.
2. **Firestore Database**: create the database (production mode).
3. **Firestore > Rules**: paste the contents of `firestore.rules` and publish.
4. **Firestore > Data**: create a collection named `admins` with a document whose ID is the User UID. Add any field, for example `name`.

Every push to `main` publishes the `public/` folder to GitHub Pages.

## Admin

Open `admin/login.html` on the published site and sign in. Add more admins by adding documents to `admins`; remove one to revoke access.

## Bring over data from the old server version

If you have `data/league.db` from the old version:

```
node scripts/export-db.mjs
```

Then sign in to the admin page and import `league-export.json` on the Dashboard. This replaces all data.

## Run locally

```
python -m http.server 3000 -d public
```

Open http://localhost:3000. It uses the same live Firebase data as the published site.

## Structure

- `public/js/league.js`: standings, scorers and validation
- `public/js/store.js`: Firestore reads and writes, image resizing
- `public/admin/`: admin pages
- `firestore.rules`: who can read and write

## Limits

The league is stored in one Firestore document, which can hold up to 1 MiB: enough for hundreds of players and matches. Pictures are resized to 400 pixels and stored separately.
