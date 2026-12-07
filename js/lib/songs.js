import { el, youtubeId, openSheet, vibrate } from './ui.js';

const DEFAULT_PATH = 'data/songs.json';
const lists = new Map();

export function getSongs(path = DEFAULT_PATH) {
    return lists.get(path) || [];
}

export async function fetchSongs(path = DEFAULT_PATH) {
    try {
        const response = await fetch(`${path}?t=${Date.now()}`);
        if (response.ok) {
            const data = await response.json();
            lists.set(path, Array.isArray(data.songs) ? data.songs : []);
        }
    } catch {
        lists.set(path, []);
    }
    return getSongs(path);
}

function hash(text, salt = '') {
    let value = 0;
    for (const char of `${salt}:${text}`) value = (value * 37 + char.charCodeAt(0)) >>> 0;
    return value;
}

export function dailySong(date, path = DEFAULT_PATH) {
    const songs = getSongs(path);
    if (!songs.length) return null;
    return songs[hash(date, 'song') % songs.length];
}

export function playSong(song) {
    if (!song) return;
    const id = youtubeId(song.youtube);
    const wrap = el('div', 'song-player');

    if (id) {
        const frame = el('iframe');
        frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
        frame.title = song.title || 'song';
        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        frame.allowFullscreen = true;
        wrap.appendChild(frame);
    } else if (song.youtube) {
        const link = el('a', 'btn btn-primary', 'open this song ♡');
        link.href = song.youtube;
        link.target = '_blank';
        link.rel = 'noopener';
        wrap.appendChild(link);
    }

    openSheet({ title: song.title || 'a song for you', node: wrap });
    vibrate(8);
}
