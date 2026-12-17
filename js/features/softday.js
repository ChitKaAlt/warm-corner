import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { config } from '../data/config.js';
import { is3DView } from '../lib/viewMode.js';
import { softMenu, softNotes, softSignals } from '../data/softday.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, openSheet, toast, vibrate, randomPick, youtubeId } from '../lib/ui.js';
import { startRain, stopRain } from '../lib/rain.js';
import { fetchSongs, getSongs, playSong } from '../lib/songs.js';

const SOFT_SONGS = 'data/soft-songs.json';
let softSongsLoaded = false;
let breathTimer = null;
let breathOn = false;

function renderSoftSong() {
    const row = $('soft-song-row');
    if (!row) return;
    const songs = getSongs(SOFT_SONGS);
    const playlist = $('soft-song-playlist');
    if (playlist) playlist.href = config.softPlaylist.url;

    if (!songs.length) {
        row.innerHTML = '';
        row.appendChild(el('div', 'soft-song-empty', 'picking a song for you ♡'));
        return;
    }

    const picked = randomPick(songs, 'lastSoftSong', { getStore, setStore });
    const song = picked.item;
    const id = youtubeId(song.youtube);
    row.innerHTML = '';

    const thumb = el('div', 'soft-song-thumb');
    if (id) {
        const img = el('img');
        img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        img.alt = '';
        thumb.appendChild(img);
    } else {
        thumb.textContent = '🎵';
    }
    const play = el('button', 'soft-song-play', '▶');
    play.setAttribute('aria-label', 'play song');
    play.addEventListener('click', () => playSong(song));
    thumb.appendChild(play);

    const info = el('div', 'soft-song-info');
    info.appendChild(el('div', 'soft-song-kicker', 'a soft song ♡'));
    info.appendChild(el('div', 'soft-song-title', song.title || 'untitled'));
    info.appendChild(el('div', 'soft-song-artist', song.artist || ''));

    row.append(thumb, info);
    const youtube = $('soft-song-youtube');
    if (youtube) youtube.href = song.youtube || config.softPlaylist.url;
}

async function loadSoftSong() {
    if (!softSongsLoaded) {
        await fetchSongs(SOFT_SONGS);
        softSongsLoaded = true;
    }
    renderSoftSong();
}

function stopBreath() {
    if (breathTimer) clearTimeout(breathTimer);
    breathTimer = null;
    breathOn = false;
    const circle = $('breath-circle');
    const text = $('breath-text');
    const button = $('breath-start');
    if (circle) circle.className = 'breath-circle';
    if (text) text.textContent = 'ready?';
    if (button) button.textContent = 'start breathing';
}

function runBreath(index) {
    if (!breathOn) return;
    const phases = [
        { text: 'breathe in', className: 'inhale', seconds: 4 },
        { text: 'hold', className: 'hold', seconds: 7 },
        { text: 'breathe out', className: 'exhale', seconds: 8 },
    ];
    const phase = phases[index];
    const circle = $('breath-circle');
    const text = $('breath-text');
    if (circle) circle.className = `breath-circle ${phase.className}`;
    if (text) text.textContent = phase.text;
    breathTimer = setTimeout(() => runBreath((index + 1) % phases.length), phase.seconds * 1000);
}

function toggleBreath() {
    if (breathOn) {
        stopBreath();
        return;
    }
    breathOn = true;
    $('breath-start').textContent = 'stop';
    runBreath(0);
    vibrate(6);
}

function sendSignal(signal) {
    try {
        navigator.clipboard?.writeText(signal.message).catch(() => {});
    } catch {
        // clipboard can be unavailable
    }
    window.open(config.contact.instagramUrl, '_blank', 'noopener');
    toast('message copied — paste it in my DMs ♡');
    vibrate(10);
}

function showResponse(item) {
    const response = $('soft-response');
    if (!response) return;
    response.innerHTML = '';
    response.hidden = false;
    response.appendChild(el('p', 'soft-response-note', item.note));

    const actions = el('div', 'soft-response-actions');
    if (item.action === 'song') {
        const button = el('button', 'btn btn-soft btn-small', 'pick a soft song ♡');
        button.addEventListener('click', async () => {
            await loadSoftSong();
            $('soft-song-row')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        actions.appendChild(button);
    }
    if (item.action === 'note') {
        const button = el('button', 'btn btn-soft btn-small', 'read a little note ♡');
        button.addEventListener('click', () => {
            const note = softNotes[Math.floor(Math.random() * softNotes.length)];
            const paper = el('div', 'paper-note');
            paper.appendChild(el('p', 'hand-note', note));
            paper.appendChild(el('p', 'note-signoff', '— for days like this ♡'));
            openSheet({ title: 'a soft note', node: paper });
        });
        actions.appendChild(button);
    }
    if (item.action === 'signal') {
        const button = el('button', 'btn btn-soft btn-small', 'send me a signal ♡');
        button.addEventListener('click', () => $('signal-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
        actions.appendChild(button);
    }
    if (item.action === 'distraction') {
        const game = el('button', 'btn btn-soft btn-small', 'a game ♡');
        game.addEventListener('click', () => $('btn-game')?.click());
        const quiet = el('button', 'btn btn-soft btn-small', 'quiet room');
        quiet.addEventListener('click', () => $('btn-quiet')?.click());
        actions.append(game, quiet);
    }
    if (actions.childElementCount) response.appendChild(actions);
}

function setupMenu() {
    const menu = $('soft-menu');
    if (!menu) return;
    menu.innerHTML = '';
    softMenu.forEach((item) => {
        const card = el('button', 'soft-menu-card');
        card.type = 'button';
        card.appendChild(el('span', 'soft-menu-emoji', item.emoji));
        card.appendChild(el('span', 'soft-menu-label', item.label));
        card.addEventListener('click', () => { showResponse(item); vibrate(6); });
        menu.appendChild(card);
    });
}

function setupSignals() {
    const row = $('signal-row');
    if (!row) return;
    row.innerHTML = '';
    softSignals.forEach((signal) => {
        const button = el('button', 'btn btn-soft btn-small signal-btn', signal.label);
        button.type = 'button';
        button.addEventListener('click', () => sendSignal(signal));
        row.appendChild(button);
    });
}

function setupNook() {
    $('nook-rain')?.addEventListener('click', () => {
        $('rain-toggle')?.click();
        vibrate(4);
    });

    const openMenuAction = (action) => {
        const item = softMenu.find((entry) => entry.action === action);
        if (!item) return;
        showResponse(item);
        $('soft-response')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        vibrate(4);
    };

    $('nook-playlist')?.addEventListener('click', () => openMenuAction('song'));
    $('nook-note')?.addEventListener('click', () => openMenuAction('note'));
}

function setupRainVisual() {
    const layer = $('soft-rain');
    if (!layer || layer.childElementCount) return;

    const count = 58;
    for (let i = 0; i < count; i += 1) {
        const drop = document.createElement('span');
        drop.className = 'rain-drop';
        drop.style.left = `${Math.random() * 100}%`;
        drop.style.height = `${10 + Math.random() * 22}px`;
        drop.style.animationDuration = `${0.7 + Math.random() * 0.9}s`;
        drop.style.animationDelay = `${-Math.random() * 2}s`;
        drop.style.opacity = `${0.2 + Math.random() * 0.35}`;
        layer.appendChild(drop);
    }
}

function setRainVisual(on) {
    $('screen-softday')?.classList.toggle('rain-on', on);
}

function applySoftMode(on) {
    $('app')?.classList.toggle('soft-mode', on);
    const toggle = $('soft-mode-toggle');
    if (toggle) toggle.checked = on;
    setStore('softMode', on);
}

function setupToggles() {
    const softToggle = $('soft-mode-toggle');
    const rainToggle = $('rain-toggle');

    const saved = getStore('softMode', false);
    applySoftMode(Boolean(saved));
    setRainVisual(false);

    softToggle?.addEventListener('change', () => {
        applySoftMode(softToggle.checked);
        toast(softToggle.checked ? 'soft mode on ♡' : 'soft mode off');
    });

    rainToggle?.addEventListener('change', () => {
        if (rainToggle.checked) {
            if (!startRain()) {
                rainToggle.checked = false;
                toast('rain is not available here');
                return;
            }
            setRainVisual(true);
        } else {
            stopRain();
            setRainVisual(false);
        }
    });
}

export function setupSoftDay() {
    setupMenu();
    setupSignals();
    setupNook();
    setupRainVisual();
    setupToggles();

    $('breath-start')?.addEventListener('click', toggleBreath);
    $('soft-song-shuffle')?.addEventListener('click', () => loadSoftSong());

    // little lamp easter egg in the nook
    $('nook-lamp')?.addEventListener('click', () => {
        const nook = document.querySelector('.softday-nook');
        if (!nook) return;
        const off = nook.classList.toggle('lamp-off');
        window.dispatchEvent(new CustomEvent('nooklamp', { detail: { on: !off } }));
        $('nook-lamp')?.setAttribute('aria-label', off ? 'turn the lamp on' : 'turn the lamp off');
        toast(off ? 'lamp off ♡' : 'lamp on ♡');
        vibrate(4);
    });

    let nook3dRequested = false;
    let nook3dInstance = null;
    const syncNookVisibility = () => {
        const nook = document.querySelector('.softday-nook');
        if (!nook) return;
        if (is3DView() && nook3dInstance) nook.classList.add('nook-3d-ready');
        else nook.classList.remove('nook-3d-ready');
    };
    const ensureNook3D = () => {
        syncNookVisibility();
        if (!is3DView()) return;
        if (navigator.connection && navigator.connection.saveData) return;
        if (nook3dRequested) return;
        nook3dRequested = true;
        import('./nook3d.js')
            .then((mod) => mod.initNook3D())
            .then((instance) => {
                nook3dInstance = instance;
                if (instance) syncNookVisibility();
            })
            .catch(() => {
                nook3dRequested = false;
                // SVG nook stays as the fallback
            });
    };
    window.addEventListener('viewmodechange', () => {
        // don't fetch the 3D module in the background just because the toggle was flipped on home;
        // wait until the rose days screen is actually open (or a 3D nook already exists)
        if (is3DView() && !nook3dInstance && !document.getElementById('screen-softday')?.classList.contains('active')) return;
        ensureNook3D();
    });
    const open = () => {
        vibrate(8);
        showScreen('softday');
        const response = $('soft-response');
        if (response) response.hidden = true;
        loadSoftSong();
        ensureNook3D();
    };
    $('room-softday')?.addEventListener('click', open);
    $('btn-softday')?.addEventListener('click', open);

    $('softday-back-btn')?.addEventListener('click', () => {
        stopBreath();
        stopRain();
        setRainVisual(false);
        const rainToggle = $('rain-toggle');
        if (rainToggle) rainToggle.checked = false;
        showScreen('home');
    });
}
