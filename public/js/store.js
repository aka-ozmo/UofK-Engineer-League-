// Reads and writes the league in Cloud Firestore.
//   league/data   the whole league, so a page view costs one read
//   images/{id}   one resized picture each (never edited, so safe to cache)
import { app } from './firebase.js';
import { getFirestore, doc, collection, getDoc, setDoc, deleteDoc, runTransaction } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js';
import * as rules from './league.js';

const db = getFirestore(app);
const leagueRef = doc(db, 'league', 'data');
const imageRef = id => doc(db, 'images', id);
const IMAGE_FIELDS = ['logo', 'photo', 'team_logo', 'home_logo', 'away_logo'];
const images = new Map();

function image(id) {
    if (!images.has(id)) {
        images.set(id, (async () => {
            try { const saved = localStorage.getItem('img:' + id); if (saved) return saved; } catch (_) { }
            const snap = await getDoc(imageRef(id));
            const data = snap.exists() ? snap.data().data : null;
            try { if (data) localStorage.setItem('img:' + id, data); } catch (_) { }
            return data;
        })().catch(() => null));
    }
    return images.get(id);
}

// Swaps image ids for the pictures themselves.
async function withImages(value) {
    if (Array.isArray(value)) return Promise.all(value.map(withImages));
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, v]) =>
        [key, IMAGE_FIELDS.includes(key) ? (v ? await image(v) : null) : await withImages(v)])));
}

let cached;
async function load() {
    cached ||= getDoc(leagueRef).then(snap => snap.exists() ? snap.data() : rules.emptyLeague());
    return cached.catch(e => { cached = null; throw e; });
}

export const view = async name => withImages(rules.view(await load(), name));

// The stored record, without pictures swapped in (used by the admin edit forms).
export const raw = async () => load();

// Shrinks a picture so that it fits comfortably in a Firestore document.
async function shrink(file) {
    const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This file is not a supported image'); });
    const scale = Math.min(1, 400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let url = canvas.toDataURL('image/webp', 0.85);
    if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png');
    if (url.length > 700000) url = canvas.toDataURL('image/jpeg', 0.85);
    return url;
}

export async function uploadImage(file) {
    const ref = doc(collection(db, 'images'));
    await setDoc(ref, { data: await shrink(file) });
    return ref.id;
}

const removeImages = ids => Promise.all([...ids].map(id => deleteDoc(imageRef(id)).catch(() => { })));

// Applies a change safely even if two admins save at once, then removes unused pictures.
export async function change(mutate) {
    const unused = await runTransaction(db, async transaction => {
        const snap = await transaction.get(leagueRef);
        const league = snap.exists() ? snap.data() : rules.emptyLeague();
        const before = rules.imageIds(league);
        mutate(league);
        transaction.set(leagueRef, league);
        const after = rules.imageIds(league);
        return [...before].filter(id => !after.has(id));
    });
    cached = null;
    await removeImages(unused);
}

// Saves a team or player together with its new picture, if one was chosen.
export async function saveWithImage(save, id, data, field) {
    const file = data[field];
    const imageId = file && file.size ? await uploadImage(file) : null;
    try {
        await change(league => rules[save](league, id, { ...data, [field]: imageId }));
    } catch (e) {
        if (imageId) await removeImages([imageId]);
        throw e;
    }
}

// Replaces everything with the contents of a file made by scripts/export-db.js.
export async function importData({ league, images: files }) {
    if (!league || !Array.isArray(league.teams) || !Array.isArray(league.matches)) throw new Error('This is not a league export file');
    const ids = {};
    for (const [name, dataUrl] of Object.entries(files || {})) {
        ids[name] = await uploadImage(await (await fetch(dataUrl)).blob());
    }
    league.teams.forEach(t => t.logo = ids[t.logo] || null);
    league.players.forEach(p => p.photo = ids[p.photo] || null);
    await change(current => Object.assign(current, league));
}
