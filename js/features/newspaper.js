import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { config } from '../data/config.js';
import { headlines, weatherLines, horoscopes, meetEdition } from '../data/newspaper.js';
import { el, istParts, youtubeId, vibrate } from '../lib/ui.js';
import { fetchSongs, dailySong, playSong } from '../lib/songs.js';

const START_DATE = '2026-12-07';

function hash(text, salt = '') {
    let value = 0;
    for (const char of `${salt}:${text}`) value = (value * 37 + char.charCodeAt(0)) >>> 0;
    return value;
}

function pick(list, date, salt) {
    const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
    const offset = hash(salt) % list.length;
    return list[(day + offset) % list.length];
}

function editionNumber(date) {
    const start = Date.parse(`${START_DATE}T00:00:00Z`);
    const today = Date.parse(`${date}T00:00:00Z`);
    return Math.max(1, Math.round((today - start) / 86400000) + 1);
}

function dateLabel(date) {
    return new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${date}T12:00:00Z`));
}

export function buildEdition(date, song = null) {
    const special = date === config.meetDate;
    return {
        date,
        displayDate: dateLabel(date),
        edition: editionNumber(date),
        headline: special ? meetEdition.headline : pick(headlines, date, 'headline'),
        weather: special ? meetEdition.weather : pick(weatherLines, date, 'weather'),
        horoscope: special ? meetEdition.horoscope : pick(horoscopes, date, 'horoscope'),
        special,
        song,
    };
}

function renderSong(song) {
    const wrap = $('paper-song');
    if (!wrap) return;
    wrap.innerHTML = '';

    if (!song) {
        wrap.hidden = true;
        return;
    }
    wrap.hidden = false;

    const id = youtubeId(song.youtube);
    const thumb = el('div', 'paper-song-thumb');
    if (id) {
        const img = el('img');
        img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        img.alt = '';
        thumb.appendChild(img);
    } else {
        thumb.textContent = '🎵';
    }

    const info = el('div', 'paper-song-info');
    info.appendChild(el('div', 'paper-label', 'song of the day'));
    info.appendChild(el('div', 'paper-song-title', song.title || 'untitled'));
    info.appendChild(el('div', 'paper-song-artist', song.artist || ''));

    const play = el('button', 'paper-song-play', '▶');
    play.setAttribute('aria-label', 'play song of the day');
    play.addEventListener('click', () => { vibrate(8); playSong(song); });

    wrap.append(thumb, info, play);
}

async function renderPaper() {
    const { date } = istParts();
    const edition = buildEdition(date, null);

    $('paper-date').textContent = `${edition.displayDate} · Edition ${String(edition.edition).padStart(3, '0')}`;
    $('paper-headline').textContent = edition.headline;
    $('paper-weather').textContent = edition.weather;
    $('paper-horoscope').textContent = edition.horoscope;
    $('paper-footer').textContent = edition.special
        ? 'a special edition, printed for today ♡'
        : 'printed with love, daily ♡';
    renderSong(null);

    try {
        await fetchSongs();
        renderSong(dailySong(date));
    } catch {
        renderSong(null);
    }
}

function openPaper() {
    vibrate(8);
    showScreen('newspaper');
    renderPaper();
}

export function setupNewspaper() {
    $('room-newspaper')?.addEventListener('click', openPaper);
    $('btn-newspaper')?.addEventListener('click', openPaper);
    $('newspaper-back-btn')?.addEventListener('click', () => showScreen('home'));
}
