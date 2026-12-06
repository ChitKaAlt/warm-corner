import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { config } from '../data/config.js';
import { getStore, setStore, removeStore } from '../lib/storage.js';
import { toast } from '../lib/ui.js';
import { loadSongs } from './music.js';

const TOKEN_KEY = 'ghToken';
const repo = config.repo;
const api = `https://api.github.com/repos/${repo.owner}/${repo.name}/contents/${repo.songsPath}`;

const token = () => getStore(TOKEN_KEY, '');
const status = (message) => { const node = $('owner-status'); if (node) node.textContent = message; };

function syncPanels() {
    const saved = Boolean(token());
    $('owner-token-panel').hidden = saved;
    $('owner-song-panel').hidden = !saved;
    status(saved ? 'token saved on this device ♡' : '');
}

function decodeBase64(value) {
    const bytes = Uint8Array.from(atob(value.replace(/\s/g, '')), c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}

function encodeBase64(value) {
    const bytes = new TextEncoder().encode(value);
    return btoa(String.fromCharCode(...bytes));
}

async function ghFetch(url, options = {}) {
    return fetch(url, {
        ...options,
        headers: {
            'Authorization': `Bearer ${token()}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            ...(options.headers || {}),
        },
    });
}

async function readFile() {
    const response = await ghFetch(`${api}?ref=${repo.branch}`);
    if (!response.ok) throw new Error(response.status === 401 ? 'invalid token' : `could not read songs.json (${response.status})`);
    const payload = await response.json();
    return { data: JSON.parse(decodeBase64(payload.content)), sha: payload.sha };
}

async function writeFile(data, sha) {
    const body = {
        message: 'content(songs): add a song ♡',
        content: encodeBase64(JSON.stringify(data, null, 2) + '\n'),
        sha,
        branch: repo.branch,
    };
    const response = await ghFetch(api, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`could not save (${response.status})`);
}

async function addSong() {
    const song = {
        title: $('song-title').value.trim(),
        artist: $('song-artist').value.trim(),
        youtube: $('song-link').value.trim(),
        note: $('song-note').value.trim(),
    };
    if (!song.title || !song.youtube) {
        status('a title and a youtube link are needed ♡');
        return;
    }

    status('saving... ♡');
    try {
        let { data, sha } = await readFile();
        data.songs = Array.isArray(data.songs) ? data.songs : [];
        data.songs.push(song);
        try {
            await writeFile(data, sha);
        } catch (err) {
            if (!String(err.message).includes('409')) throw err;
            const fresh = await readFile();
            fresh.data.songs.push(song);
            await writeFile(fresh.data, fresh.sha);
        }
        ['song-title', 'song-artist', 'song-link', 'song-note'].forEach(id => { $(id).value = ''; });
        status('saved ♡ it goes live in about a minute');
        toast('added to the rotation ♡');
        await loadSongs();
    } catch (err) {
        status(String(err.message || 'something went wrong'));
    }
}

export function setupOwner() {
    syncPanels();

    $('owner-token-save')?.addEventListener('click', () => {
        const value = $('owner-token').value.trim();
        if (!value) { status('paste a token first ♡'); return; }
        setStore(TOKEN_KEY, value);
        $('owner-token').value = '';
        syncPanels();
        toast('token saved on this device ♡');
    });

    $('song-save')?.addEventListener('click', addSong);

    $('owner-forget')?.addEventListener('click', () => {
        removeStore(TOKEN_KEY);
        syncPanels();
        toast('token forgotten ♡');
    });

    $('owner-back-btn')?.addEventListener('click', () => showScreen('home'));

    let holdTimer = null;
    let held = false;
    const musicCard = $('btn-music');
    musicCard?.addEventListener('pointerdown', () => {
        held = false;
        holdTimer = setTimeout(() => { held = true; showScreen('owner'); }, 600);
    });
    const cancel = () => { clearTimeout(holdTimer); holdTimer = null; };
    musicCard?.addEventListener('pointerup', cancel);
    musicCard?.addEventListener('pointercancel', cancel);
    musicCard?.addEventListener('pointerleave', cancel);
    musicCard?.addEventListener('click', (e) => {
        if (held) { e.preventDefault(); e.stopImmediatePropagation(); held = false; }
    }, true);
}
