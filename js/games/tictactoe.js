// hugs & kisses — tic-tac-toe. You plant kisses, the site sends hugs.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxNotes, sfxTone } from '../lib/sfx.js';

const KISS = '💋';
const HUG = '🤗';
const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
];

let cells = [];
let board = Array(9).fill(null);
let playing = false;
let busy = false;
let aiTimer = null;
let firstPlayer = 'you';
let tally = { you: 0, me: 0, tie: 0 };
let statusEl = null;

function loadTally() {
    const saved = getStore('tttTally', null);
    if (saved && typeof saved === 'object') {
        tally = {
            you: Number(saved.you) || 0,
            me: Number(saved.me) || 0,
            tie: Number(saved.tie) || 0,
        };
    }
}

function renderTally() {
    const you = $('ttt-you');
    const me = $('ttt-me');
    const tie = $('ttt-tie');
    if (you) you.textContent = `${KISS} ${tally.you}`;
    if (me) me.textContent = `${HUG} ${tally.me}`;
    if (tie) tie.textContent = `🤝 ${tally.tie}`;
}

function setStatus(text, tone = '') {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.dataset.tone = tone;
}

function findWinner(b) {
    for (const line of LINES) {
        const [a, c, d] = line;
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return { who: b[a], line };
    }
    return null;
}

function emptyCells(b = board) {
    const out = [];
    for (let i = 0; i < 9; i++) if (!b[i]) out.push(i);
    return out;
}

function minimax(b, turn, depth) {
    const win = findWinner(b);
    if (win) return win.who === 'me' ? 10 - depth : depth - 10;
    if (b.every(Boolean)) return 0;
    let best = turn === 'me' ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
        if (b[i]) continue;
        b[i] = turn;
        const score = minimax(b, turn === 'me' ? 'you' : 'me', depth + 1);
        b[i] = null;
        best = turn === 'me' ? Math.max(best, score) : Math.min(best, score);
    }
    return best;
}

function chooseAiMove() {
    const empties = emptyCells();
    if (!empties.length) return -1;
    const scored = empties.map((i) => {
        board[i] = 'me';
        const score = minimax(board, 'you', 0);
        board[i] = null;
        return { i, score };
    });
    const best = Math.max(...scored.map((s) => s.score));
    const bestMoves = scored.filter((s) => s.score === best);
    // cute but beatable: sometimes gets distracted and doesn't take the best square
    const distract = best > 0 ? 0.32 : 0.2;
    if (Math.random() < distract) {
        const safe = scored.filter((s) => s.score !== best && s.score > -10);
        if (safe.length) return safe[Math.floor(Math.random() * safe.length)].i;
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)].i;
}

function place(index, who) {
    board[index] = who;
    const cell = cells[index];
    if (!cell) return;
    cell.classList.add(who === 'you' ? 'kiss' : 'hug');
    cell.innerHTML = `<span class="ttt-mark">${who === 'you' ? KISS : HUG}</span>`;
    cell.disabled = true;
    cell.setAttribute('aria-label', who === 'you' ? 'your kiss' : 'my hug');
}

function finishRound(who, line = []) {
    playing = false;
    busy = false;
    if (line.length) {
        line.forEach((i) => cells[i]?.classList.add('win'));
    }
    if (who === 'you') {
        tally.you += 1;
        setStatus('you win, obviously ♡', 'you');
        sfxNotes([660, 880, 1100], { dur: 0.14, gain: 0.055, gap: 0.08 });
        vibrate([12, 40, 18]);
    } else if (who === 'me') {
        tally.me += 1;
        setStatus('hug attack wins 🤗', 'me');
        sfxNotes([494, 392], { dur: 0.16, type: 'triangle', gain: 0.05, gap: 0.11 });
        vibrate([10, 30, 12]);
    } else {
        tally.tie += 1;
        setStatus('tie. we\'re too good.', 'tie');
        sfxTone(523, { dur: 0.16, gain: 0.05 });
        vibrate(8);
    }
    setStore('tttTally', tally);
    renderTally();
}

function aiTurn() {
    if (!playing) return;
    busy = true;
    setStatus('hugging… 🤗');
    aiTimer = setTimeout(() => {
        aiTimer = null;
        if (!playing) { busy = false; return; }
        const move = chooseAiMove();
        if (move >= 0) {
            place(move, 'me');
            sfxTone(360 + move * 18, { dur: 0.09, type: 'triangle', gain: 0.045 });
            vibrate(6);
        }
        busy = false;
        const win = findWinner(board);
        if (win) { finishRound(win.who, win.line); return; }
        if (board.every(Boolean)) { finishRound('tie'); return; }
        setStatus('your turn — plant a kiss ♡');
    }, 480);
}

function handleCellClick(index) {
    if (!playing || busy || board[index]) return;
    place(index, 'you');
    vibrate(5);
    sfxTone(680 + index * 26, { dur: 0.09, gain: 0.05 });
    const win = findWinner(board);
    if (win) { finishRound(win.who, win.line); return; }
    if (board.every(Boolean)) { finishRound('tie'); return; }
    aiTurn();
}

export function startTictactoe() {
    stopTictactoe();
    loadTally();
    renderTally();
    board = Array(9).fill(null);
    playing = true;
    busy = false;
    cells.forEach((cell) => {
        cell.className = 'ttt-cell';
        cell.disabled = false;
        cell.innerHTML = '';
        cell.setAttribute('aria-label', 'empty square');
    });
    const starter = firstPlayer;
    firstPlayer = firstPlayer === 'you' ? 'me' : 'you';
    if (starter === 'you') {
        setStatus('your turn — plant a kiss ♡');
    } else {
        setStatus('i go first 🤗');
        aiTurn();
    }
}

export function stopTictactoe() {
    playing = false;
    busy = false;
    if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
    }
}

export function resizeTictactoe() {
    // layout is pure CSS grid; nothing to resize
}

export function setupTictactoe() {
    statusEl = $('ttt-status');
    const boardEl = $('ttt-board');
    if (!boardEl) return;

    boardEl.innerHTML = '';
    cells = [];
    for (let i = 0; i < 9; i++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ttt-cell';
        button.dataset.i = String(i);
        button.setAttribute('aria-label', 'empty square');
        button.addEventListener('click', () => handleCellClick(i));
        boardEl.appendChild(button);
        cells.push(button);
    }

    $('ttt-new')?.addEventListener('click', () => {
        if (state.currentScreen !== 'tictactoe') return;
        vibrate(6);
        sfxTone(600, { dur: 0.08, gain: 0.045 });
        startTictactoe();
    });
    $('ttt-back-btn')?.addEventListener('click', () => {
        stopTictactoe();
        showScreen('home');
    });
}
