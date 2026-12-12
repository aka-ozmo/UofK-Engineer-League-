// Turns the old SQLite database into a file the admin page can import.
//   node scripts/export-db.mjs     (needs Node 22.13 or newer, no packages)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const dbPath = process.env.DB_PATH || path.join(root, 'data/league.db');
if (!fs.existsSync(dbPath)) { console.error(`No database found at ${dbPath}`); process.exit(1); }
const db = new DatabaseSync(dbPath, { readOnly: true });
const all = table => db.prepare(`SELECT * FROM ${table}`).all().map(row => ({ ...row }));

const images = {};
function image(url) {
    if (!url) return null;
    const file = path.join(root, 'server/uploads', path.basename(url));
    if (!fs.existsSync(file)) { console.warn(`Missing image, skipped: ${file}`); return null; }
    const type = { '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(file).toLowerCase()] || 'image/jpeg';
    images[url] = `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
    return url;
}

const goals = all('goals');
const awards = all('player_awards').filter(a => a.award_type === 'MAN_OF_THE_MATCH');
const league = {
    groups: all('groups'),
    faculties: all('faculties'),
    teams: all('teams').map(t => ({ ...t, logo: image(t.logo), description: t.description || '' })),
    players: all('players').map(p => ({ ...p, photo: image(p.photo) })),
    matches: all('matches').map(m => ({
        ...m,
        goals: goals.filter(g => g.match_id === m.id).map(({ player_id, team_id, goal_count }) => ({ player_id, team_id, goal_count })),
        man_of_match_player_id: awards.find(a => a.match_id === m.id)?.player_id ?? null
    }))
};
league.nextId = 1 + Math.max(0, ...[...league.teams, ...league.players, ...league.matches].map(x => x.id));

fs.writeFileSync(path.join(root, 'league-export.json'), JSON.stringify({ league, images }));
console.log(`Wrote league-export.json: ${league.teams.length} teams, ${league.players.length} players, ${league.matches.length} matches.`);
