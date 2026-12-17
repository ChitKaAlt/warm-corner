// love 2048 - slide, merge and grow from 2 all the way to "my love ♡".
// (flirty little labels kick in from 16: kiss → hug → sweetheart → my person → cutieee → babyyyy → hottie → my love)
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxNotes, sfxTone } from '../lib/sfx.js';

const SIZE = 4;
const MERGE_DELAY = 150;
const LABELS = {
    16: 'kiss',
    32: 'hug',
    64: 'sweetheart',
    128: 'my person',
    256: 'cutieee',
    512: 'babyyyy',
    1024: 'hottie',
    2048: 'my love',
};
const VECTORS = {
    left: { dr: 0, dc: -1 },
    right: { dr: 0, dc: 1 },
    up: { dr: -1, dc: 0 },
    down: { dr: 1, dc: 0 },
};
const KEY_DIRS = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down',
    A: 'left', D: 'right', W: 'up', S: 'down',
};

let boardEl = null;
let tilesLayer = null;
let scoreEl = null;
let bestEl = null;
let overlayEl = null;
let keepBtn = null;
let undoBtn = null;
let grid = [];
let score = 0;
let best = 0;
let running = false;
let animating = false;
let won = false;
let undoSnapshot = null;
let nextId = 1;
let timers = [];
let swipeStart = null;

function later(fn, ms) {
    const id = setTimeout(() => {
        timers = timers.filter((t) => t !== id);
        fn();
    }, ms);
    timers.push(id);
    return id;
}

function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
}

function emptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}

function eachTile(fn) {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (grid[r][c]) fn(grid[r][c]);
        }
    }
}

function setTileVisual(tile) {
    const face = tile.face;
    face.dataset.v = String(Math.min(tile.value, 2048));
    face.classList.toggle('v-super', tile.value > 2048);
    const label = LABELS[tile.value] || '';
    face.innerHTML = `<span class="l2048-num">${tile.value}</span>${label ? `<span class="l2048-label">${label}</span>` : ''}`;
    tile.el.setAttribute('aria-label', label ? `${tile.value} ${label}` : String(tile.value));
}

function positionTile(tile) {
    tile.el.style.setProperty('--r', String(tile.r));
    tile.el.style.setProperty('--c', String(tile.c));
}

function makeTile(value, r, c, isNew = false) {
    const tile = { id: nextId++, value, r, c, mergedThisTurn: false, mergedAway: false };
    const el = document.createElement('div');
    el.className = 'l2048-tile' + (isNew ? ' is-new' : '');
    const face = document.createElement('div');
    face.className = 'l2048-face';
    el.appendChild(face);
    tile.el = el;
    tile.face = face;
    setTileVisual(tile);
    positionTile(tile);
    tilesLayer.appendChild(el);
    return tile;
}

function addTile(value, r, c, isNew = false) {
    const tile = makeTile(value, r, c, isNew);
    grid[r][c] = tile;
    if (isNew) later(() => tile.el.classList.remove('is-new'), 300);
    return tile;
}

function spawnRandomTile() {
    const empties = [];
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (!grid[r][c]) empties.push([r, c]);
        }
    }
    if (!empties.length) return null;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    return addTile(Math.random() < 0.9 ? 2 : 4, r, c, true);
}

function canMove() {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const tile = grid[r][c];
            if (!tile) return true;
            if (c + 1 < SIZE && grid[r][c + 1] && grid[r][c + 1].value === tile.value) return true;
            if (r + 1 < SIZE && grid[r + 1][c] && grid[r + 1][c].value === tile.value) return true;
        }
    }
    return false;
}

function hasWon() {
    let found = false;
    eachTile((tile) => { if (tile.value >= 2048) found = true; });
    return found;
}

function overlayActive() {
    return !!overlayEl && overlayEl.classList.contains('active');
}

function updateUndoButton() {
    if (undoBtn) undoBtn.disabled = !undoSnapshot || animating;
}

function updateScore(gained) {
    if (!gained) return;
    score += gained;
    if (scoreEl) scoreEl.textContent = String(score);
    if (score > best) {
        best = score;
        setStore('love2048Best', best);
        if (bestEl) bestEl.textContent = '🏆 ' + best;
    }
}

function snapshot() {
    return {
        grid: grid.map((row) => row.map((tile) => (tile ? tile.value : 0))),
        score,
        won,
    };
}

function move(dir) {
    if (!running || animating || overlayActive()) return;
    const vec = VECTORS[dir];
    if (!vec) return;

    const before = snapshot();
    const touched = new Set();
    const mergedAway = [];
    const mergedInto = new Set();
    let moved = false;
    let gained = 0;

    eachTile((tile) => {
        tile.mergedThisTurn = false;
        tile.mergedAway = false;
    });

    const rows = [0, 1, 2, 3];
    const cols = [0, 1, 2, 3];
    const rowOrder = vec.dr > 0 ? [...rows].reverse() : rows;
    const colOrder = vec.dc > 0 ? [...cols].reverse() : cols;

    for (const r of rowOrder) {
        for (const c of colOrder) {
            const tile = grid[r][c];
            if (!tile) continue;
            let nr = r;
            let nc = c;
            let merged = false;
            while (true) {
                const tr = nr + vec.dr;
                const tc = nc + vec.dc;
                if (tr < 0 || tr >= SIZE || tc < 0 || tc >= SIZE) break;
                const other = grid[tr][tc];
                if (!other) { nr = tr; nc = tc; continue; }
                if (other.value === tile.value && !other.mergedThisTurn) {
                    grid[r][c] = null;
                    tile.r = tr;
                    tile.c = tc;
                    tile.mergedAway = true;
                    other.mergedThisTurn = true;
                    other.value *= 2;
                    gained += other.value;
                    mergedAway.push(tile);
                    mergedInto.add(other);
                    touched.add(tile);
                    touched.add(other);
                    moved = true;
                    merged = true;
                }
                break;
            }
            if (merged) continue;
            if (nr !== r || nc !== c) {
                grid[r][c] = null;
                grid[nr][nc] = tile;
                tile.r = nr;
                tile.c = nc;
                touched.add(tile);
                moved = true;
            }
        }
    }

    if (!moved) return;

    animating = true;
    undoSnapshot = before;
    updateUndoButton();
    touched.forEach(positionTile);
    updateScore(gained);
    vibrate(gained >= 64 ? [8, 24, 10] : 4);
    if (gained) {
        const notes = gained >= 128 ? [523, 659, 784, 1046] : gained >= 32 ? [523, 659, 784] : [523, 659];
        sfxNotes(notes, { dur: 0.1, type: 'sine', gain: 0.05, gap: 0.05 });
    }

    later(() => {
        mergedAway.forEach((tile) => tile.el.remove());
        mergedInto.forEach((tile) => {
            setTileVisual(tile);
            tile.el.classList.add('is-merged');
            later(() => tile.el.classList.remove('is-merged'), 300);
        });
        spawnRandomTile();
        animating = false;
        updateUndoButton();
        if (!won && hasWon()) {
            won = true;
            showWin();
            return;
        }
        if (!canMove()) showGameOver();
    }, MERGE_DELAY);
}

function showWin() {
    if (!overlayEl) return;
    $('l2048-overlay-emoji').textContent = '💞';
    $('l2048-overlay-title').textContent = 'you made 2048!';
    $('l2048-overlay-sub').textContent = `${LABELS[2048]} — ${score} points. keep going?`;
    $('l2048-retry-btn').textContent = 'new game ♡';
    if (keepBtn) keepBtn.hidden = false;
    overlayEl.classList.add('active');
    sfxNotes([523, 659, 784, 1046, 1318], { dur: 0.18, gain: 0.06, gap: 0.09 });
    vibrate([12, 40, 24]);
}

function showGameOver() {
    if (!overlayEl) return;
    running = false;
    $('l2048-overlay-emoji').textContent = '🥺';
    $('l2048-overlay-title').textContent = 'no more moves';
    $('l2048-overlay-sub').textContent = `you scored ${score} ♡ best ${best}`;
    $('l2048-retry-btn').textContent = 'try again ♡';
    if (keepBtn) keepBtn.hidden = true;
    overlayEl.classList.add('active');
    sfxNotes([440, 349, 294], { dur: 0.18, type: 'triangle', gain: 0.05, gap: 0.12 });
    vibrate([18, 50, 18]);
}

function undo() {
    if (!running || animating || !undoSnapshot) return;
    const snap = undoSnapshot;
    undoSnapshot = null;
    clearTimers();
    score = snap.score;
    won = snap.won;
    animating = false;
    if (scoreEl) scoreEl.textContent = String(score);
    if (overlayEl) overlayEl.classList.remove('active');
    if (keepBtn) keepBtn.hidden = true;
    grid = emptyGrid();
    tilesLayer.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const value = snap.grid[r][c];
            if (value) addTile(value, r, c, false);
        }
    }
    updateUndoButton();
    sfxTone(392, { dur: 0.1, gain: 0.05, slideTo: 330 });
}

export function startLove2048() {
    stopLove2048();
    best = Number(getStore('love2048Best', 0)) || 0;
    score = 0;
    won = false;
    animating = false;
    running = true;
    undoSnapshot = null;
    nextId = 1;
    grid = emptyGrid();
    tilesLayer.innerHTML = '';
    if (scoreEl) scoreEl.textContent = '0';
    if (bestEl) bestEl.textContent = '🏆 ' + best;
    if (overlayEl) overlayEl.classList.remove('active');
    if (keepBtn) keepBtn.hidden = true;
    updateUndoButton();
    spawnRandomTile();
    spawnRandomTile();
}

export function stopLove2048() {
    running = false;
    animating = false;
    swipeStart = null;
    clearTimers();
    if (overlayEl) overlayEl.classList.remove('active');
    if (keepBtn) keepBtn.hidden = true;
}

export function resizeLove2048() {
    // the board is sized with CSS; nothing to resize
}

export function setupLove2048() {
    boardEl = $('l2048-board');
    tilesLayer = $('l2048-tiles');
    scoreEl = $('l2048-score');
    bestEl = $('l2048-best');
    overlayEl = $('l2048-overlay');
    keepBtn = $('l2048-keep-btn');
    undoBtn = $('l2048-undo');
    if (!boardEl || !tilesLayer) return;

    // swipe (touch + mouse drag)
    boardEl.addEventListener('pointerdown', (e) => {
        if (state.currentScreen !== 'love2048') return;
        swipeStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
    });
    boardEl.addEventListener('pointermove', (e) => {
        if (!swipeStart || e.pointerId !== swipeStart.id) return;
        const dx = e.clientX - swipeStart.x;
        const dy = e.clientY - swipeStart.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
        const dir = Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 ? 'right' : 'left')
            : (dy > 0 ? 'down' : 'up');
        swipeStart = null;
        move(dir);
    });
    const endSwipe = () => { swipeStart = null; };
    boardEl.addEventListener('pointerup', endSwipe);
    boardEl.addEventListener('pointercancel', endSwipe);
    boardEl.addEventListener('pointerleave', endSwipe);

    // keyboard
    document.addEventListener('keydown', (e) => {
        if (state.currentScreen !== 'love2048') return;
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const dir = KEY_DIRS[e.key];
        if (!dir) return;
        e.preventDefault();
        move(dir);
    });

    // buttons
    $('l2048-new')?.addEventListener('click', () => {
        vibrate(6);
        startLove2048();
    });
    undoBtn?.addEventListener('click', () => {
        vibrate(5);
        undo();
    });
    $('l2048-keep-btn')?.addEventListener('click', () => {
        vibrate(6);
        overlayEl.classList.remove('active');
        keepBtn.hidden = true;
        sfxTone(659, { dur: 0.12, gain: 0.05, slideTo: 880 });
    });

    // 16 background cells behind the tiles
    const bg = $('l2048-bg');
    if (bg) bg.innerHTML = '<span></span>'.repeat(SIZE * SIZE);

    $('l2048-retry-btn')?.addEventListener('click', () => startLove2048());
    $('l2048-back-btn')?.addEventListener('click', () => {
        stopLove2048();
        showScreen('home');
    });
}
