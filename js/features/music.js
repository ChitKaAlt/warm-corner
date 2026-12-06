import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { config } from '../data/config.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, istParts, youtubeId, openSheet, vibrate } from '../lib/ui.js';

let songs = [];

export function getSongs() {
    return songs;
}

function dateIndex() {
    const { date } = istParts();
    const key = `songPick:${date}`;
    let index = getStore(key, null);
    if (!Number.isInteger(index) || index < 0 || index >= songs.length) {
        let hash = 0;
        for (const char of date) hash = (hash * 37 + char.charCodeAt(0)) >>> 0;
        index = songs.length ? hash % songs.length : 0;
        setStore(key, index);
    }
    return index;
}

function openPlayer(song, id) {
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
}

function render() {
    const card = $('song-card');
    const label = $('home-song-label');
    const index = songs.length ? dateIndex() : -1;
    const song = index >= 0 ? songs[index] : null;

    if (label) label.textContent = song ? `${song.title} — ${song.artist}` : 'our songs ♡';
    if (!card) return;
    card.innerHTML = '';

    if (!song) {
        card.appendChild(el('div', 'song-empty', 'the first song is coming soon ♡'));
        return;
    }

    const id = youtubeId(song.youtube);
    const row = el('div', 'song-row');
    const thumb = el('div', 'song-thumb');
    if (id) {
        const img = el('img');
        img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        img.alt = '';
        thumb.appendChild(img);
    } else {
        thumb.textContent = '🎵';
    }
    const play = el('button', 'song-play', '▶');
    play.setAttribute('aria-label', 'play song');
    play.addEventListener('click', () => { openPlayer(song, id); vibrate(10); });
    thumb.appendChild(play);

    const info = el('div', 'song-info');
    info.appendChild(el('div', 'song-kicker', `today's song ♡ ${songs.length > 1 ? `${index + 1}/${songs.length}` : ''}`));
    info.appendChild(el('div', 'song-title', song.title || 'untitled'));
    info.appendChild(el('div', 'song-artist', song.artist || ''));
    if (song.note) info.appendChild(el('p', 'hand-note song-note', song.note));
    row.append(thumb, info);
    card.appendChild(row);
}

export async function loadSongs() {
    try {
        const response = await fetch(`data/songs.json?t=${Date.now()}`);
        if (response.ok) {
            const data = await response.json();
            songs = Array.isArray(data.songs) ? data.songs : [];
        }
    } catch {
        songs = [];
    }
    render();
}

export function setupMusic() {
    $('btn-music')?.addEventListener('click', () => { render(); showScreen('music'); });
    $('music-back-btn')?.addEventListener('click', () => showScreen('home'));

    $('song-shuffle')?.addEventListener('click', () => {
        if (songs.length < 2) { vibrate(5); return; }
        const current = dateIndex();
        let next = current;
        while (next === current) next = Math.floor(Math.random() * songs.length);
        setStore(`songPick:${istParts().date}`, next);
        render();
        vibrate(10);
    });

    const playlist = $('playlist-link');
    const music = $('playlist-music-link');
    if (playlist) playlist.href = config.playlist.url;
    if (music) music.href = config.playlist.musicUrl;

    loadSongs();
}
