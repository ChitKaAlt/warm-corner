// bubble wrap ♡ — tap or drag across the sheet to pop every bubble.
// 63 different sheets, dealt from a shuffled bag so each one shows up before any repeats.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxNotes, sfxPop, sfxPrize } from '../lib/sfx.js';

// '#' = bubble, '.' = empty spot. First row sets the column count.
const SHEETS = [
    // classics & patterns (5 wide)
    { name: 'classic', rows: ['#####', '#####', '#####', '#####', '#####', '#####'] },
    { name: 'frame', rows: ['#####', '#...#', '#...#', '#...#', '#...#', '#####'] },
    { name: 'checker', rows: ['#.#.#', '.#.#.', '#.#.#', '.#.#.', '#.#.#', '.#.#.'] },
    { name: 'diagonal', rows: ['.##.#', '##.##', '#.##.', '.##.#', '##.##', '#.##.'] },
    { name: 'confetti', rows: ['##.#.', '.###.', '#.##.', '.###.', '.##.#', '#.###'] },
    // jumbo sheets (4 wide, bigger bubbles)
    { name: 'jumbo', rows: ['####', '####', '####', '####', '####'] },
    { name: 'big heart', rows: ['#..#', '####', '####', '.##.'] },
    { name: 'cookie', rows: ['.##.', '####', '####', '.##.'] },
    { name: 'donut', rows: ['####', '#..#', '#..#', '####'] },
    // packs & patterns (6-8 wide)
    { name: 'big pack', rows: ['######', '######', '######', '######', '######', '######', '######', '######'] },
    { name: 'spiral', rows: ['######', '.....#', '####.#', '#..#.#', '#....#', '######'] },
    { name: 'polka', rows: ['##..##', '##..##', '..##..', '..##..', '##..##', '##..##', '..##..', '..##..'] },
    { name: 'waves', rows: ['##..##', '..##..', '##..##', '..##..', '##..##', '..##..', '##..##'] },
    { name: 'double heart', rows: ['.##.##', '######', '######', '.####.', '..##..'] },
    { name: 'bubble ring', rows: ['.####.', '##..##', '#....#', '#....#', '##..##', '.####.'] },
    { name: 'k for khushi', rows: ['##...#', '##..#.', '##.#..', '###...', '##.#..', '##..#.', '##...#'] },
    { name: 'mega', rows: ['#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######'] },
    { name: 'mega pack', rows: ['########', '########', '########', '########', '########', '########', '########', '########'] },
    // giant bubbles (3 wide)
    { name: 'big bubbles', rows: ['###', '###', '###', '###'] },
    // mini shapes — quick pops with chunky bubbles (5-6 wide)
    { name: 'mini star', rows: ['..#..', '.###.', '#####', '.###.', '.#.#.'] },
    { name: 'mini heart', rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
    { name: 'mini gem', rows: ['..#..', '.###.', '#####', '.###.', '..#..'] },
    { name: 'mini ring', rows: ['.###.', '#...#', '#...#', '#...#', '.###.'] },
    { name: 'mini smiley', rows: ['#####', '#.#.#', '#####', '#...#', '.###.'] },
    { name: 'mini moon', rows: ['.###.', '##...', '##...', '##...', '.###.'] },
    { name: 'mini love letter', rows: ['#####', '##.##', '#.#.#', '##.##', '#####'] },
    { name: 'mini flower', rows: ['.#.#.', '#####', '.###.', '#####', '.#.#.'] },
    { name: 'mini butterfly', rows: ['##.##', '#####', '.###.', '#####', '##.##'] },
    { name: 'mini home', rows: ['..#..', '.###.', '#####', '#.#.#', '#####'] },
    { name: 'mini kiss', rows: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'] },
    { name: 'mini cupcake', rows: ['.#.#.', '.###.', '#####', '#####', '#.#.#', '#.#.#'] },
    { name: 'mini music note', rows: ['..###', '..#.#', '..#..', '..#..', '###..', '###..'] },
    { name: 'mini mushroom', rows: ['.###.', '#####', '#####', '..#..', '.###.', '.###.'] },
    { name: 'mini bunny', rows: ['#...#', '#...#', '#####', '#.#.#', '#####', '.###.'] },
    { name: 'mini lips', rows: ['##..##', '######', '######', '.####.'] },
    { name: 'mini cloud', rows: ['..##..', '.####.', '######', '######', '.####.'] },
    { name: 'mini daisy', rows: ['.#..#.', '######', '.####.', '######', '.#..#.'] },
    { name: 'mini rainbow', rows: ['.####.', '######', '##..##', '##..##', '##..##'] },
    { name: 'mini arrow', rows: ['..##..', '.####.', '######', '.####.', '..##..', '..##..'] },
    // detailed shapes (10 wide)
    { name: 'heart', rows: ['..##..##..', '.###..###.', '.########.', '##########', '##########', '.########.', '..######..', '...####...', '....##....'] },
    { name: 'star', rows: ['....##....', '...####...', '...####...', '##########', '.########.', '..######..', '..######..', '.###..###.', '.##....##.', '##......##'] },
    { name: 'smiley', rows: ['..######..', '.########.', '##########', '##..##..##', '##..##..##', '##########', '##########', '###.##.###', '####..####', '..######..'] },
    { name: 'moon', rows: ['..#####...', '.####.....', '####......', '###.......', '###.......', '###.......', '###.......', '####......', '.####.....', '..#####...'] },
    { name: 'gem', rows: ['..######..', '.########.', '##########', '##########', '.########.', '..######..', '...####...', '....##....'] },
    { name: 'ring', rows: ['...####...', '.########.', '###....###', '##......##', '##......##', '##......##', '##......##', '###....###', '.########.', '...####...'] },
    { name: 'home', rows: ['....##....', '...####...', '..######..', '.########.', '##########', '.########.', '.#.####.#.', '.#.####.#.', '.###..###.', '.###..###.'] },
    { name: 'love letter', rows: ['##########', '#.######.#', '##.####.##', '###.##.###', '####..####', '##########', '##########'] },
    { name: 'flower', rows: ['..##..##..', '.###..###.', '.###..###.', '.########.', '..######..', '...####...', '....##....', '....##....', '.##.##.##.', '###.##.###', '.#..##..#.', '....##....'] },
    { name: 'butterfly', rows: ['.#..##..#.', '##..##..##', '###.##.###', '##########', '##########', '.##.##.##.', '###.##.###', '###.##.###', '##..##..##', '.#..##..#.'] },
    { name: 'bunny', rows: ['.##....##.', '.###..###.', '.###..###.', '.###..###.', '.########.', '##########', '##########', '###.##.###', '##########', '####..####', '.########.', '..######..'] },
    { name: 'kiss', rows: ['###....###', '####..####', '.########.', '..######..', '...####...', '...####...', '..######..', '.########.', '####..####', '###....###'] },
    { name: 'cupcake', rows: ['...####...', '..######..', '.########.', '##########', '##########', '.########.', '..######..', '.##.##.##.', '.##.##.##.', '..######..'] },
    { name: 'mushroom', rows: ['...####...', '.########.', '###.##.###', '##########', '##########', '.########.', '...####...', '...####...', '..######..', '..######..'] },
    { name: 'music note', rows: ['...#####..', '...####...', '...###....', '...##.....', '...##.....', '...##.....', '...##.....', '.####.....', '######....', '.####.....'] },
    { name: 'lips', rows: ['..##..##..', '.########.', '####..####', '##########', '.########.', '..######..'] },
    { name: 'cloud', rows: ['..###.###.', '.########.', '##########', '##########', '##########', '.########.', '..######..'] },
    { name: 'rainbow', rows: ['...####...', '..######..', '.###..###.', '###....###', '##......##', '##......##', '##......##'] },
    { name: 'arrow', rows: ['....##....', '...####...', '..######..', '.########.', '##########', '...####...', '...####...', '...####...'] },
    { name: 'sun', rows: ['....##....', '#...##...#', '..######..', '.########.', '##########', '##########', '.########.', '..######..', '#...##...#', '....##....'] },
    { name: 'bear', rows: ['.##....##.', '.###..###.', '..######..', '.########.', '##########', '###.##.###', '##########', '####..####', '.########.', '..######..'] },
    { name: 'kitty', rows: ['##......##', '###....###', '####..####', '##########', '##..##..##', '##########', '##########', '###.##.###', '.########.', '..######..'] },
    { name: 'crown', rows: ['.#..##..#.', '.#..##..#.', '.##.##.##.', '.##.##.##.', '##########', '##########', '##########'] },
    { name: 'daisy', rows: ['..##..##..', '.###..###.', '.###..###.', '.########.', '##########', '##########', '.########.', '.###..###.', '.###..###.', '..##..##..'] },
];

const SWEET = [
    'cute', 'cutie', 'kiss', 'kisses', 'mwah', 'sweet', 'soft', 'boop', 'mine', 'love',
    'baby', 'pretty', '♡', 'hug', 'cozy', 'smile', 'angel', 'yum',
];
const SPICY = [
    'hot', 'sexy', 'naughty', 'tease me', 'tasty', 'bite', 'wink', 'shh',
    'cuddle', 'bedtime', 'trouble', 'tempting',
    'kiss me', 'take me', 'want you', 'you\'re mine', 'good girl', 'come here',
    'neck kiss', 'slow kiss',
];

// Her favourite colours: three shades each of blue, pink and purple.
const TINTS = {
    blue: ['sky', 'ice', 'periwinkle'],
    pink: ['blush', 'rose', 'bubblegum'],
    purple: ['lilac', 'lavender', 'violet'],
};
const TINT_CYCLE = ['blue', 'pink', 'purple', 'blue', 'pink', 'purple', 'blue', 'pink', 'purple'];

let sheetEl = null;
let doneEl = null;
let hintEl = null;
let doneSubEl = null;
let bubbles = [];
let popped = 0;
let total = 0;
let dragging = false;
let lastPoint = null;
let doneTimer = null;
let bag = [];
let lastSheetIndex = -1;

function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function pickSheet() {
    if (!bag.length) {
        bag = shuffle(SHEETS.map((_, index) => index));
        if (bag.length > 1 && bag[bag.length - 1] === lastSheetIndex) {
            [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
        }
    }
    lastSheetIndex = bag.pop();
    return SHEETS[lastSheetIndex];
}

function pickPrizeNotes(count, maxLen = 12) {
    const spicyPool = SPICY.filter((text) => text.length <= maxLen);
    const sweetPool = SWEET.filter((text) => text.length <= maxLen);
    const spicyCount = Math.min(spicyPool.length, Math.max(1, Math.round(count * 0.45)));
    const sweetCount = Math.min(sweetPool.length, count - spicyCount);
    const spicy = shuffle(spicyPool).slice(0, spicyCount).map((text) => ({ text, tone: 'spicy' }));
    const sweet = shuffle(sweetPool).slice(0, sweetCount).map((text) => ({ text, tone: 'sweet' }));
    return shuffle([...spicy, ...sweet]);
}

function gapFor(cols) {
    if (cols >= 10) return 3;
    if (cols >= 8) return 4;
    if (cols === 7) return 5;
    if (cols === 6) return 6;
    if (cols === 3) return 10;
    return 8;
}

function clearFloats() {
    sheetEl?.parentElement?.querySelectorAll('.bubble-float').forEach((node) => node.remove());
}

function showFloatNote(bubble, text, tone) {
    const wrap = sheetEl?.parentElement;
    if (!wrap) return;
    const br = bubble.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    const float = document.createElement('span');
    float.className = 'bubble-float';
    float.dataset.tone = tone || 'sweet';
    float.textContent = text;
    float.style.left = `${br.left + br.width / 2 - wr.left}px`;
    float.style.top = `${br.top + br.height / 2 - wr.top}px`;
    wrap.appendChild(float);
    setTimeout(() => float.remove(), 1500);
}

function updateCount() {
    const count = $('bubble-popped');
    const all = $('bubble-total');
    if (count) count.textContent = `${popped} / ${bubbles.length}`;
    if (all) all.textContent = `✨ ${total}`;
}

function buildSheet() {
    if (!sheetEl) return;
    if (doneTimer) {
        clearTimeout(doneTimer);
        doneTimer = null;
    }
    clearFloats();
    const sheet = pickSheet();
    popped = 0;
    dragging = false;
    lastPoint = null;
    sheetEl.classList.remove('all-popped');
    if (doneEl) doneEl.classList.remove('active');
    sheetEl.innerHTML = '';
    bubbles = [];

    const cols = sheet.rows[0].length;
    const dense = cols >= 10;
    const positions = [];
    sheet.rows.forEach((row, r) => {
        for (let c = 0; c < cols; c++) {
            if (row[c] === '#') positions.push({ r, c });
        }
    });
    sheetEl.dataset.cols = String(cols);
    sheetEl.style.setProperty('--bubble-cols', String(cols));
    sheetEl.style.setProperty('--bubble-gap', `${gapFor(cols)}px`);

    // smaller grids get shorter notes so every word fits inside its bubble;
    // on the detailed 10-wide sheets notes float up out of the bubble instead
    const maxLen = dense ? 12 : cols >= 8 ? 5 : cols === 7 ? 6 : cols === 6 ? 8 : 12;
    const prizeNotes = pickPrizeNotes(Math.max(3, Math.min(10, Math.round(positions.length / 6))), maxLen);
    const prizeAt = new Map();
    shuffle(positions.map((_, index) => index))
        .slice(0, prizeNotes.length)
        .forEach((posIndex, noteIndex) => prizeAt.set(posIndex, prizeNotes[noteIndex]));

    // one balanced colour family per bubble (shuffled so the sheet looks scattered), then a random shade
    const families = shuffle(positions.map((_, index) => TINT_CYCLE[index % TINT_CYCLE.length]));

    positions.forEach((pos, index) => {
        const bubble = document.createElement('button');
        bubble.type = 'button';
        bubble.className = 'bubble';
        bubble.style.gridRow = String(pos.r + 1);
        bubble.style.gridColumn = String(pos.c + 1);
        bubble.setAttribute('aria-label', 'bubble');
        const shades = TINTS[families[index]];
        bubble.dataset.tint = shades[Math.floor(Math.random() * shades.length)];
        const note = prizeAt.get(index);
        if (note) {
            bubble.classList.add('prize');
            if (dense) {
                bubble.dataset.note = note.text;
                bubble.dataset.tone = note.tone;
            } else {
                const badge = document.createElement('span');
                badge.className = 'bubble-prize';
                badge.dataset.tone = note.tone;
                if (note.text.length > 6) badge.dataset.long = '1';
                badge.textContent = note.text;
                bubble.appendChild(badge);
            }
        }
        sheetEl.appendChild(bubble);
        bubbles.push(bubble);
    });

    if (doneSubEl) doneSubEl.textContent = `${bubbles.length} bubbles. very satisfying.`;
    if (hintEl) hintEl.textContent = `${sheet.name} sheet ♡ · tap or drag to pop`;
    updateCount();
}

function popBubble(bubble) {
    if (!bubble || !bubble.classList.contains('bubble') || bubble.classList.contains('popped')) return;
    const prize = bubble.classList.contains('prize');
    bubble.classList.add('popped');
    bubble.disabled = true;
    bubble.tabIndex = -1;
    popped += 1;
    total += 1;
    setStore('bubbleTotal', total);
    updateCount();
    if (prize) {
        vibrate([5, 26, 9]);
        sfxPop(1.2);
        sfxPrize();
        if (bubble.dataset.note) showFloatNote(bubble, bubble.dataset.note, bubble.dataset.tone);
    } else {
        vibrate(3);
        sfxPop();
    }
    if (popped >= bubbles.length) {
        sheetEl.classList.add('all-popped');
        vibrate([12, 40, 22]);
        doneTimer = setTimeout(() => {
            doneTimer = null;
            if (state.currentScreen !== 'bubble') return;
            doneEl?.classList.add('active');
            sfxNotes([660, 880, 1100, 1318], { dur: 0.14, gain: 0.05, gap: 0.07 });
        }, 420);
    }
}

function bubbleAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el || !el.closest) return null;
    const bubble = el.closest('.bubble');
    return bubble && sheetEl && sheetEl.contains(bubble) ? bubble : null;
}

function onPointerDown(e) {
    if (state.currentScreen !== 'bubble') return;
    dragging = true;
    lastPoint = { x: e.clientX, y: e.clientY };
    const bubble = bubbleAt(e.clientX, e.clientY);
    if (bubble) popBubble(bubble);
    if (e.pointerType !== 'mouse') e.preventDefault();
}

function onPointerMove(e) {
    if (!dragging || state.currentScreen !== 'bubble') return;
    if (e.pointerType === 'mouse' && e.buttons === 0) {
        dragging = false;
        lastPoint = null;
        return;
    }
    const x = e.clientX;
    const y = e.clientY;
    if (lastPoint) {
        const dx = x - lastPoint.x;
        const dy = y - lastPoint.y;
        const steps = Math.min(8, Math.max(1, Math.ceil(Math.hypot(dx, dy) / 16)));
        for (let s = 1; s <= steps; s += 1) {
            const bubble = bubbleAt(lastPoint.x + (dx * s) / steps, lastPoint.y + (dy * s) / steps);
            if (bubble) popBubble(bubble);
        }
    }
    lastPoint = { x, y };
}

function onPointerUp() {
    dragging = false;
    lastPoint = null;
}

export function startBubble() {
    stopBubble();
    total = Number(getStore('bubbleTotal', 0)) || 0;
    buildSheet();
}

export function stopBubble() {
    dragging = false;
    lastPoint = null;
    if (doneTimer) {
        clearTimeout(doneTimer);
        doneTimer = null;
    }
    clearFloats();
    doneEl?.classList.remove('active');
}

export function resizeBubble() {
    // the sheet sizes itself with CSS grid; nothing to resize
}

export function setupBubble() {
    sheetEl = $('bubble-sheet');
    doneEl = $('bubble-done');
    hintEl = $('bubble-hint');
    doneSubEl = $('bubble-done-sub');
    if (!sheetEl) return;

    sheetEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    sheetEl.addEventListener('touchmove', (e) => {
        if (state.currentScreen === 'bubble') e.preventDefault();
    }, { passive: false });
    // keyboard activation (Enter / Space on a focused bubble)
    sheetEl.addEventListener('click', (e) => {
        const bubble = e.target.closest ? e.target.closest('.bubble') : null;
        if (bubble) popBubble(bubble);
    });

    const fresh = () => {
        if (state.currentScreen !== 'bubble') return;
        vibrate(6);
        buildSheet();
    };
    $('bubble-new')?.addEventListener('click', fresh);
    $('bubble-again-btn')?.addEventListener('click', fresh);
    $('bubble-back-btn')?.addEventListener('click', () => {
        stopBubble();
        showScreen('home');
    });
}
