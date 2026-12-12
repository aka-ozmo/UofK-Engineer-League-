// Static version of the public site for GitHub Pages.
//   node scripts/pages.js export  -> snapshot the local database into static-data/
//   node scripts/pages.js build   -> assemble the site into dist/
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const data = path.join(root, 'static-data');
const dist = path.join(root, 'dist');
const port = 3999;

async function exportData() {
    const server = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: port }, stdio: 'inherit' });
    const base = `http://localhost:${port}`;
    try {
        for (let i = 0; ; i++) {
            try { if ((await fetch(`${base}/api/health`)).ok) break; } catch (e) { if (i > 50) throw e; }
            await new Promise(r => setTimeout(r, 200));
        }
        fs.rmSync(data, { recursive: true, force: true });
        const save = async (name) => {
            const res = await fetch(`${base}/api/public/${name}`);
            if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
            // Uploaded images must be relative: Pages serves the site from /<repo>/
            const text = (await res.text()).replace(/"\/uploads\//g, '"uploads/');
            const file = path.join(data, 'api', `${name}.json`);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, text);
            return JSON.parse(text);
        };
        for (const name of ['stats', 'groups', 'players', 'matches', 'recent-results', 'standings', 'top-scorers', 'faculties']) await save(name);
        for (const team of await save('teams')) await save(`teams/${team.id}`);
        fs.cpSync(path.join(root, 'server/uploads'), path.join(data, 'uploads'), { recursive: true });
    } finally {
        server.kill();
    }
}

function build() {
    fs.rmSync(dist, { recursive: true, force: true });
    // The admin panel needs a server, so it is left out
    fs.cpSync(path.join(root, 'public'), dist, { recursive: true, filter: src => path.basename(src) !== 'admin' });
    fs.cpSync(data, dist, { recursive: true });
    const appFile = path.join(dist, 'js/app.js');
    const app = fs.readFileSync(appFile, 'utf8');
    const patched = app.replace('await fetch(url)', "await fetch(url.replace('/api/public/', 'api/') + '.json')");
    if (patched === app) throw new Error('Could not patch fetch() in js/app.js');
    fs.writeFileSync(appFile, patched);
}

const command = process.argv[2];
if (command === 'export') exportData().catch(e => { console.error(e); process.exit(1); });
else if (command === 'build') build();
else { console.error('Usage: node scripts/pages.js export|build'); process.exit(1); }
