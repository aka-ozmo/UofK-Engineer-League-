// League rules and calculations. No Firebase here: everything works on one plain
// object, { nextId, groups, faculties, teams, players, matches }.

const FACULTIES = ['Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Computer Engineering', 'Chemical Engineering', 'Architectural Engineering'];

export function emptyLeague() {
    return {
        nextId: 1,
        groups: ['A', 'B', 'C', 'D', 'E', 'F'].map((code, i) => ({ id: i + 1, code, name: `Group ${code}` })),
        faculties: FACULTIES.map((name, i) => ({ id: i + 1, name, short_name: name.split(' ')[0], color: '#155EEF' })),
        teams: [], players: [], matches: []
    };
}

const fail = message => { throw new Error(message); };
const byId = (list, id) => list.find(x => x.id === Number(id));
const byText = (a, b) => String(a).localeCompare(String(b));
const when = m => `${m.match_date}${m.match_time}`;

// ---------- Views ----------

function teamRow(league, t) {
    return { ...t, faculty: byId(league.faculties, t.faculty_id)?.name || '', group: byId(league.groups, t.group_id)?.name || null };
}

const teamList = league => league.teams.map(t => teamRow(league, t)).sort((a, b) => byText(a.name, b.name));

function matchRow(league, m) {
    const home = byId(league.teams, m.home_team_id), away = byId(league.teams, m.away_team_id);
    return {
        ...m,
        home_team: home?.name, home_logo: home?.logo, away_team: away?.name, away_logo: away?.logo,
        group: byId(league.groups, m.group_id)?.name || null,
        man_of_match: byId(league.players, m.man_of_match_player_id)?.full_name || null
    };
}

function goalsByPlayer(league) {
    const totals = new Map();
    for (const m of league.matches) {
        if (m.status !== 'Completed') continue;
        for (const g of m.goals) totals.set(g.player_id, (totals.get(g.player_id) || 0) + g.goal_count);
    }
    return totals;
}

function playerList(league) {
    const goals = goalsByPlayer(league);
    return league.players.map(p => {
        const team = byId(league.teams, p.team_id);
        return { ...p, team: team.name, team_logo: team.logo, faculty: byId(league.faculties, team.faculty_id)?.name || '', goals: goals.get(p.id) || 0 };
    }).sort((a, b) => byText(a.team, b.team) || a.jersey_number - b.jersey_number || byText(a.full_name, b.full_name));
}

function standings(league) {
    return league.groups.map(group => {
        const table = teamList(league).filter(t => t.group_id === group.id)
            .map(t => ({ teamId: t.id, team: t.name, logo: t.logo, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0 }));
        const rows = new Map(table.map(r => [r.teamId, r]));
        for (const m of league.matches) {
            if (m.group_id !== group.id || m.status !== 'Completed') continue;
            const h = rows.get(m.home_team_id), a = rows.get(m.away_team_id);
            if (!h || !a) continue;
            h.played++; a.played++;
            h.gf += m.home_score; h.ga += m.away_score; a.gf += m.away_score; a.ga += m.home_score;
            if (m.home_score > m.away_score) { h.won++; h.pts += 3; a.lost++; }
            else if (m.home_score < m.away_score) { a.won++; a.pts += 3; h.lost++; }
            else { h.drawn++; h.pts++; a.drawn++; a.pts++; }
        }
        table.forEach(r => r.gd = r.gf - r.ga);
        table.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || byText(a.team, b.team));
        return { ...group, table };
    });
}

const groupList = league => league.groups.map(g => ({ ...g, teams: teamList(league).filter(t => t.group_id === g.id) }));

// Answers the same questions the old server API did, e.g. view(league, 'teams/3').
export function view(league, name) {
    const [kind, id] = name.split('/');
    if (kind === 'stats') return { teams: league.teams.length, groups: league.groups.length, matches: league.matches.length, faculties: new Set(league.teams.map(t => t.faculty_id)).size };
    if (kind === 'overview') {
        const count = status => league.matches.filter(m => m.status === status).length;
        return { teams: league.teams.length, players: league.players.length, matches: league.matches.length, completed: count('Completed'), upcoming: count('Upcoming'), groups: league.groups.length };
    }
    if (kind === 'faculties') return [...league.faculties].sort((a, b) => byText(a.name, b.name));
    if (kind === 'groups') return groupList(league);
    if (kind === 'standings') return standings(league);
    if (kind === 'players') return playerList(league);
    if (kind === 'top-scorers') return playerList(league).filter(p => p.goals > 0).sort((a, b) => b.goals - a.goals || byText(a.full_name, b.full_name)).map(p => ({ ...p, logo: p.team_logo }));
    if (kind === 'matches') return league.matches.map(m => matchRow(league, m)).sort((a, b) => byText(when(a), when(b)));
    if (kind === 'recent-results') return view(league, 'matches').filter(m => m.status === 'Completed').reverse().slice(0, 5);
    if (kind === 'teams' && !id) return teamList(league);
    if (kind === 'teams') {
        const team = byId(league.teams, id) || fail('Team not found');
        return { ...teamRow(league, team), players: league.players.filter(p => p.team_id === team.id).sort((a, b) => a.jersey_number - b.jersey_number) };
    }
    fail('Unknown request');
}

// ---------- Changes (each one edits the league object in place) ----------

// Adds a new record, or updates the one with this id.
function upsert(league, list, id, values) {
    if (id) Object.assign(byId(list, id) || fail('This item no longer exists'), values);
    else list.push({ id: league.nextId++, ...values });
}

export function saveTeam(league, id, data) {
    const name = String(data.name || '').trim();
    if (!name || !byId(league.faculties, data.faculty_id)) fail('Name and faculty are required');
    if (data.group_id && !byId(league.groups, data.group_id)) fail('Invalid group');
    if (league.teams.some(t => t.id !== Number(id) && t.name.toLowerCase() === name.toLowerCase())) fail('A team with this name already exists');
    upsert(league, league.teams, id, {
        name, faculty_id: Number(data.faculty_id), group_id: data.group_id ? Number(data.group_id) : null,
        description: data.description || '', ...(data.logo && { logo: data.logo })
    });
}

export function savePlayer(league, id, data) {
    const name = String(data.full_name || '').trim();
    const number = Number(data.jersey_number);
    if (!name || !byId(league.teams, data.team_id) || !Number.isInteger(number) || number < 1 || !['GK', 'DF', 'MF', 'FW'].includes(data.position)) {
        fail('Valid team, name, jersey number and position are required');
    }
    const teamId = Number(data.team_id);
    if (league.players.some(p => p.id !== Number(id) && p.team_id === teamId && p.jersey_number === number)) fail('That jersey number is already taken in this team');
    const old = id && byId(league.players, id);
    if (old && old.team_id !== teamId && league.matches.some(m => m.man_of_match_player_id === old.id || m.goals.some(g => g.player_id === old.id))) {
        fail('This player has goals or awards. Remove them before changing team');
    }
    upsert(league, league.players, id, { team_id: teamId, full_name: name, jersey_number: number, position: data.position, ...(data.photo && { photo: data.photo }) });
}

export function saveMatch(league, id, data) {
    const home = byId(league.teams, data.home_team_id), away = byId(league.teams, data.away_team_id);
    if (!home || !away || home === away) fail('Select two different teams');
    if (data.group_id && !byId(league.groups, data.group_id)) fail('Invalid group');
    const status = data.status || 'Upcoming';
    if (!['Upcoming', 'Completed', 'Cancelled'].includes(status)) fail('Invalid status');
    const done = status === 'Completed';
    const score = value => {
        const n = value === null || value === '' || value === undefined ? NaN : Number(value);
        return Number.isInteger(n) && n >= 0 ? n : fail('Enter both scores before completing a match');
    };
    const inMatch = playerId => {
        const p = byId(league.players, playerId);
        return p && (p.team_id === home.id || p.team_id === away.id) ? p : null;
    };
    const goals = done ? (data.goals || []).map(g => {
        const count = Number(g.goal_count || 1);
        const player = inMatch(g.player_id);
        if (!player || player.team_id !== Number(g.team_id)) fail('Selected player does not belong to the credited team');
        if (!Number.isInteger(count) || count < 1) fail('Invalid goal data');
        return { player_id: player.id, team_id: player.team_id, goal_count: count };
    }) : [];
    let award = null;
    if (done && data.man_of_match_player_id) {
        award = (inMatch(data.man_of_match_player_id) || fail('Man of the Match must belong to one of the playing teams')).id;
    }
    upsert(league, league.matches, id, {
        home_team_id: home.id, away_team_id: away.id, group_id: data.group_id ? Number(data.group_id) : null,
        match_date: String(data.match_date || '').trim() || 'TBA', match_time: String(data.match_time || '').trim() || 'TBA',
        status, home_score: done ? score(data.home_score) : null, away_score: done ? score(data.away_score) : null,
        goals, man_of_match_player_id: award
    });
}

export function renameGroup(league, id, data) {
    const name = String(data.name || '').trim();
    if (!name) fail('Group name is required');
    if (league.groups.some(g => g.id !== Number(id) && g.name.toLowerCase() === name.toLowerCase())) fail('A group with this name already exists');
    (byId(league.groups, id) || fail('Group not found')).name = name;
}

function removePlayers(league, ids) {
    league.players = league.players.filter(p => !ids.has(p.id));
    for (const m of league.matches) {
        m.goals = m.goals.filter(g => !ids.has(g.player_id));
        if (ids.has(m.man_of_match_player_id)) m.man_of_match_player_id = null;
    }
}

export function deletePlayer(league, id) {
    removePlayers(league, new Set([Number(id)]));
}

export function deleteTeam(league, id) {
    const teamId = Number(id);
    league.matches = league.matches.filter(m => m.home_team_id !== teamId && m.away_team_id !== teamId);
    removePlayers(league, new Set(league.players.filter(p => p.team_id === teamId).map(p => p.id)));
    league.teams = league.teams.filter(t => t.id !== teamId);
}

export function deleteMatch(league, id) {
    league.matches = league.matches.filter(m => m.id !== Number(id));
}

export const imageIds = league => new Set([...league.teams.map(t => t.logo), ...league.players.map(p => p.photo)].filter(Boolean));
