import { el, youtubeId, openSheet, vibrate } from './ui.js';

let songs = [];

export function getSongs() {
    return songs;
}

export async function fetchSongs() {
    try {
        const response = await fetch(`data/songs.json?t=${Date.now()}`);
        if (response.ok) {
            const data = await response.json();
            songs = Array.isArray(data.songs) ? data.songs : [];
        }
    } catch {
        songs = [];
    }
    return songs;
}

function hash(text, salt = '') {
    let value = 0;
    for (const char of `${salt}:${text}`) value = (value * 37 + char.charCodeAt(0)) >>> 0;
    return value;
}

export function dailySong(date) {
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
