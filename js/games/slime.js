// squishy slime ♡ — poke, press or drag a wobbly soft-body blob in her favourite colours.
// "fresh blob" deals a new rest shape (30 shapes, shuffled bag); the blob keeps a gentle memory
// of every squish/stretch (a slowly relaxing "mold") and has a bunch of little expressions.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate, toast } from '../lib/ui.js';
import { sfxSquelch, sfxChime, sfxPop } from '../lib/sfx.js';

const N = 40;
const FLAVORS = ['blue', 'pink', 'purple'];
const FLAVOR_NAMES = { blue: 'blue raspberry', pink: 'strawberry', purple: 'grape' };
const MOLD_CUTE = 0.17;     // how far the mold can warp a normal blob
const MOLD_MONSTER = 0.62;  // ...and a fully grown blob monster (deep lumps + drips)
const MOLD_DECAY = 0.025;   // mold relax rate (slowed by 90% at full monster)
const GOO_MONSTER = 0.7;    // goo level at which it officially becomes a blob monster
const GOO_DECAY = 0.0035;   // goo slowly calms down when left alone
const GOO_POKE = 0.015;     // goo per finger poke
const GOO_PRESS = 0.02;     // goo when a press is released
const GOO_STRETCH = 0.04;   // goo when a stretch is released
const STRETCH_CAPTURE = 0.24; // how much of a stretch pose the mold remembers
const PRESS_CAPTURE = 0.10;   // ...and of a press
const POKE_DENT = 0.032;    // mold dent from one poke
const BUBBLE_COUNT = 6;

const PALETTES = {
    blue: {
        light: {
            hi: '#EFFAFF', mid: '#A9D9F8', deep: '#6AB1EB', edge: '#4A8CCB',
            gloss: 'rgba(255,255,255,0.82)', glossSoft: 'rgba(255,255,255,0.35)',
            face: 'rgba(52,44,78,0.86)', glint: 'rgba(255,255,255,0.92)',
            blush: 'rgba(246,143,184,0.5)', shadow: 'rgba(78,59,92,0.22)',
            bgTop: '#F3F9FF', bgBottom: '#FDECF5',
        },
        dark: {
            hi: '#C3E8FF', mid: '#4F8BB9', deep: '#2B5377', edge: '#9FD0F4',
            gloss: 'rgba(255,255,255,0.5)', glossSoft: 'rgba(255,255,255,0.22)',
            face: 'rgba(255,246,253,0.94)', glint: 'rgba(34,30,52,0.85)',
            blush: 'rgba(255,158,196,0.42)', shadow: 'rgba(0,0,0,0.42)',
            bgTop: '#262040', bgBottom: '#1B1725',
        },
    },
    pink: {
        light: {
            hi: '#FFF3F9', mid: '#F9BFDB', deep: '#EC8DBC', edge: '#CE5F97',
            gloss: 'rgba(255,255,255,0.85)', glossSoft: 'rgba(255,255,255,0.38)',
            face: 'rgba(74,40,66,0.86)', glint: 'rgba(255,255,255,0.92)',
            blush: 'rgba(255,120,164,0.42)', shadow: 'rgba(78,59,92,0.22)',
            bgTop: '#F5F8FF', bgBottom: '#FDE9F3',
        },
        dark: {
            hi: '#FFC2DE', mid: '#A8547A', deep: '#622F49', edge: '#FFA9CE',
            gloss: 'rgba(255,255,255,0.5)', glossSoft: 'rgba(255,255,255,0.22)',
            face: 'rgba(255,246,253,0.94)', glint: 'rgba(52,24,40,0.85)',
            blush: 'rgba(255,158,196,0.5)', shadow: 'rgba(0,0,0,0.42)',
            bgTop: '#2A1F3D', bgBottom: '#1B1725',
        },
    },
    purple: {
        light: {
            hi: '#F6EFFF', mid: '#CFB4F5', deep: '#9E7BE2', edge: '#7451BC',
            gloss: 'rgba(255,255,255,0.82)', glossSoft: 'rgba(255,255,255,0.35)',
            face: 'rgba(52,38,84,0.86)', glint: 'rgba(255,255,255,0.92)',
            blush: 'rgba(246,143,184,0.5)', shadow: 'rgba(78,59,92,0.22)',
            bgTop: '#F4F8FF', bgBottom: '#F9ECFA',
        },
        dark: {
            hi: '#D8BDFF', mid: '#6B4DA6', deep: '#3F2C64', edge: '#C9A9F2',
            gloss: 'rgba(255,255,255,0.5)', glossSoft: 'rgba(255,255,255,0.22)',
            face: 'rgba(255,246,253,0.94)', glint: 'rgba(40,24,64,0.85)',
            blush: 'rgba(255,158,196,0.45)', shadow: 'rgba(0,0,0,0.42)',
            bgTop: '#282044', bgBottom: '#1B1725',
        },
    },
};

const wrapAngle = (a) => {
    let x = a;
    while (x > Math.PI) x -= Math.PI * 2;
    while (x < -Math.PI) x += Math.PI * 2;
    return x;
};
// flat-topped bump — good for ears / toes / crown points that need a bit of width
const plateau = (ang, center, width) => Math.exp(-Math.pow(Math.abs(wrapAngle(ang - center)) / width, 4));
// signed distance to the nearest edge-midpoint direction of a regular n-gon
const fold = (t, n) => {
    const period = (Math.PI * 2) / n;
    const x = ((t % period) + period) % period;
    return x > period / 2 ? x - period : x;
};
// regular polygon: `rot` points at an edge midpoint, corners sit at rot ± π/n
const polygon = (ang, n, rot, inradius) => inradius / Math.cos(fold(ang - rot, n));

const HEART = (ux, uy) => {
    let r = 1.05 - 0.28 * uy;
    const top = Math.max(0, -uy);
    r -= 0.62 * Math.pow(top, 1.3) * Math.exp(-(ux * ux) / 0.07);
    r *= 1 - 0.14 * Math.pow(Math.max(0, uy), 4);
    return r;
};

// Rest shapes. Each is a radius function of the point's angle; radii are normalised so the
// furthest point sits at R * extent. The face sits on the shape's own origin (auto-centred),
// `faceNudge` shifts it a hair, `faceShift` moves it sideways for lopsided shapes.
const SHAPES = [
    { name: 'classic', extent: 1.08, fn: () => 1 },
    { name: 'heart', extent: 1.12, fn: HEART },
    { name: 'star', extent: 1.12, fn: (ux, uy, ang) => 0.86 + 0.26 * Math.cos(5 * (ang + Math.PI / 2)) },
    { name: 'cube', extent: 1.1, fn: (ux, uy) => Math.pow(Math.pow(Math.abs(ux), 5) + Math.pow(Math.abs(uy), 5), -0.2) },
    {
        name: 'teardrop',
        extent: 1.16,
        fn: (ux, uy, ang) => {
            const delta = Math.abs(wrapAngle(ang + Math.PI / 2)); // 0 at the top tip, π at the bottom
            const alpha = 0.62;
            const cone = 1.02 * Math.sin(alpha) / Math.sin(alpha + Math.max(0.0001, Math.min(delta, 1.2)));
            const c = 0.28;
            const rb = 0.86;
            const under = rb * rb - c * c * Math.sin(delta) * Math.sin(delta);
            const belly = -c * Math.cos(delta) + Math.sqrt(Math.max(0.0001, under));
            return Math.max(cone, belly);
        },
    },
    {
        name: 'bunny',
        extent: 1.42,
        faceNudge: 0.02,
        fn: (ux, uy, ang) => 0.86
            - 0.1 * plateau(ang, -Math.PI / 2, 0.16)
            + 0.85 * plateau(ang, -Math.PI / 2 - 0.42, 0.19)
            + 0.85 * plateau(ang, -Math.PI / 2 + 0.42, 0.19),
    },
    {
        name: 'kitty',
        extent: 1.24,
        faceNudge: 0.03,
        fn: (ux, uy, ang) => 0.95
            - 0.05 * plateau(ang, -Math.PI / 2, 0.16)
            + 0.52 * plateau(ang, -Math.PI / 2 - 0.68, 0.18)
            + 0.52 * plateau(ang, -Math.PI / 2 + 0.68, 0.18),
    },
    { name: 'goo', extent: 1.08, fn: (ux, uy, ang) => 0.98 + 0.07 * Math.sin(ang * 3 + 0.7) + 0.05 * Math.cos(ang * 2 - 0.4) + 0.035 * Math.sin(ang * 5 + 1.3) },
    // ── the next 22 ──
    {
        name: 'flower',
        extent: 1.12,
        fn: (ux, uy, ang) => 0.72 + 0.42 * Math.pow(0.5 + 0.5 * Math.cos(6 * (ang + Math.PI / 2)), 0.8),
    },
    {
        name: 'sparkle',
        extent: 1.14,
        fn: (ux, uy, ang) => 0.6 + 0.52 * Math.pow(Math.abs(Math.cos(2 * ang)), 1.2),
    },
    {
        name: 'snow',
        extent: 1.12,
        fn: (ux, uy, ang) => 0.7 + 0.38 * Math.pow(Math.abs(Math.cos(3 * ang)), 1.1),
    },
    {
        name: 'clover',
        extent: 1.12,
        fn: (ux, uy, ang) => 0.72 + 0.34 * Math.pow(Math.abs(Math.cos(2 * ang)), 0.7),
    },
    {
        name: 'cloud',
        extent: 1.14,
        fn: (ux, uy, ang) => {
            let r = 0.76;
            r += 0.3 * plateau(ang, -Math.PI / 2 - 0.95, 0.36);
            r += 0.36 * plateau(ang, -Math.PI / 2, 0.42);
            r += 0.3 * plateau(ang, -Math.PI / 2 + 0.95, 0.36);
            r -= 0.08 * Math.max(0, uy);
            return r;
        },
    },
    {
        name: 'crescent',
        extent: 1.12,
        faceShift: [-0.2, 0.02],
        fn: (ux, uy, ang) => 1.0 - 0.55 * Math.exp(-Math.pow(wrapAngle(ang) / 0.8, 2)) + 0.06 * Math.max(0, -ux),
    },
    {
        name: 'spade',
        extent: 1.14,
        fn: (ux, uy, ang) => {
            const delta = Math.abs(wrapAngle(ang + Math.PI / 2)); // 0 at the top tip
            const alpha = 0.72;
            const cone = 1.25 * Math.sin(alpha) / Math.sin(alpha + Math.max(0.0001, Math.min(delta, 1.4)));
            const lobes = 0.72
                + 0.55 * plateau(ang, Math.PI / 2 - 0.5, 0.38)
                + 0.55 * plateau(ang, Math.PI / 2 + 0.5, 0.38);
            return Math.max(cone, lobes);
        },
    },
    { name: 'diamond', extent: 1.12, fn: (ux, uy) => 1 / (Math.abs(ux) + Math.abs(uy)) },
    {
        name: 'egg',
        extent: 1.12,
        fn: (ux, uy) => (1 / Math.sqrt((ux * ux) / (0.86 * 0.86) + (uy * uy) / (1.05 * 1.05))) * (1 - 0.07 * Math.max(0, -uy)),
    },
    {
        name: 'pill',
        extent: 1.1,
        fn: (ux, uy) => Math.pow(Math.pow(Math.abs(ux) / 1.18, 3.4) + Math.pow(Math.abs(uy) / 0.8, 3.4), -1 / 3.4),
    },
    {
        name: 'triangle',
        extent: 1.18,
        fn: (ux, uy, ang) => polygon(ang, 3, -Math.PI / 6, 0.62),
    },
    {
        name: 'hexagon',
        extent: 1.12,
        fn: (ux, uy, ang) => polygon(ang, 6, -Math.PI / 6, 0.88),
    },
    {
        name: 'crown',
        extent: 1.2,
        fn: (ux, uy, ang) => 0.86
            + 0.34 * plateau(ang, -Math.PI / 2, 0.2)
            + 0.3 * plateau(ang, -Math.PI / 2 - 0.6, 0.2)
            + 0.3 * plateau(ang, -Math.PI / 2 + 0.6, 0.2),
    },
    { name: 'bow', extent: 1.14, fn: (ux, uy) => 0.7 + 0.4 * Math.pow(Math.abs(ux), 0.8) },
    {
        name: 'peach',
        extent: 1.12,
        fn: (ux, uy, ang) => 1.0
            - 0.2 * plateau(ang, -Math.PI / 2, 0.22)
            - 0.07 * plateau(ang, Math.PI / 2, 0.16)
            + 0.05 * Math.abs(ux),
    },
    {
        name: 'berry',
        extent: 1.12,
        fn: (ux, uy, ang) => {
            let r = 1.04 - 0.24 * uy;
            r *= 1 - 0.18 * Math.pow(Math.max(0, uy), 3);
            r -= 0.06 * plateau(ang, -Math.PI / 2, 0.5);
            return r;
        },
    },
    {
        name: 'mushroom',
        extent: 1.16,
        fn: (ux, uy) => 1.04 - 0.48 * (0.5 + 0.5 * Math.tanh((uy - 0.35) * 8)),
    },
    {
        name: 'ghost',
        extent: 1.12,
        fn: (ux, uy, ang) => 0.97 + 0.11 * Math.pow(Math.max(0, uy), 0.7) * Math.sin(ang * 8 + 0.8),
    },
    {
        name: 'paw',
        extent: 1.14,
        fn: (ux, uy, ang) => 0.78
            + 0.26 * plateau(ang, -Math.PI / 2 - 0.9, 0.2)
            + 0.3 * plateau(ang, -Math.PI / 2 - 0.32, 0.2)
            + 0.3 * plateau(ang, -Math.PI / 2 + 0.32, 0.2)
            + 0.26 * plateau(ang, -Math.PI / 2 + 0.9, 0.2),
    },
    {
        name: 'butterfly',
        extent: 1.22,
        fn: (ux, uy, ang) => 0.52
            + 0.56 * plateau(ang, -Math.PI / 2 - 1.02, 0.34)
            + 0.56 * plateau(ang, -Math.PI / 2 + 1.02, 0.34)
            + 0.32 * plateau(ang, Math.PI / 2 - 0.85, 0.3)
            + 0.32 * plateau(ang, Math.PI / 2 + 0.85, 0.3),
    },
    {
        name: 'sun',
        extent: 1.14,
        fn: (ux, uy, ang) => 0.8 + 0.28 * Math.pow(Math.abs(Math.cos(4 * ang)), 5),
    },
    {
        name: 'fish',
        extent: 1.18,
        fn: (ux, uy, ang) => {
            const body = 1 / Math.sqrt(Math.pow(ux / 0.98, 2) + Math.pow(uy / 0.7, 2));
            const tail = 0.34 * plateau(ang, Math.PI - 0.42, 0.3)
                + 0.34 * plateau(ang, Math.PI + 0.42, 0.3)
                - 0.1 * plateau(ang, Math.PI, 0.22);
            return body + tail;
        },
    },
];

const sim = {
    running: false,
    width: 0,
    height: 0,
    dpr: 1,
    cx: 0,
    cy: 0,
    R: 100,
    points: [],
    pointers: new Map(),      // active fingers on the blob: pointerId -> { x, y, startX, startY, mode: 'press' | 'grab', points, ux, uy }
    pointerSeq: 0,
    flavor: 'blue',
    shapeIndex: 0,
    shapeBag: [],
    faceNx: 0,
    faceNy: 0,
    squishes: 0,
    total: 0,
    dots: [],
    charms: [],
    bursts: [],
    time: 0,
    last: 0,
    hintDimmed: false,
    goo: 0,
    wasMonster: false,
    squish: 0,
    expr: 'happy',
    exprUntil: 0,
    nextIdleExpr: 4,
    blinkAt: 2,
    blinkUntil: 0,
    lookX: 0,
    lookY: 0,
    lookTX: 0,
    lookTY: 0,
    lookUntil: 0,
    bokeh: [],
    bubbles: [],
    popFX: [],
    ripples: [],
    hearts: [],
    nextIdleJiggle: 6,
    nextHeart: 3,
    grabSpark: 0,
};

let canvas = null;
let ctx = null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDark = () => document.documentElement.dataset.theme === 'dark';

// how monstrous is it right now? 0 = cute blob (goo ≤ 0.2), 1 = full blob monster (goo ≥ 0.7)
const monsterLevel = () => clamp((sim.goo - 0.2) / (GOO_MONSTER - 0.2), 0, 1);
const isMonster = () => sim.goo >= GOO_MONSTER;
const moldLimit = () => MOLD_CUTE + (MOLD_MONSTER - MOLD_CUTE) * monsterLevel();

function palette() {
    return PALETTES[sim.flavor][isDark() ? 'dark' : 'light'];
}

function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function nextShapeIndex() {
    if (!sim.shapeBag.length) {
        sim.shapeBag = shuffle(SHAPES.map((_, i) => i));
        if (sim.shapeBag.length > 1 && sim.shapeBag[sim.shapeBag.length - 1] === sim.shapeIndex) {
            [sim.shapeBag[0], sim.shapeBag[sim.shapeBag.length - 1]] = [sim.shapeBag[sim.shapeBag.length - 1], sim.shapeBag[0]];
        }
    }
    let idx = sim.shapeBag.pop();
    if (idx === sim.shapeIndex && sim.shapeBag.length) {
        const swap = sim.shapeBag.pop();
        sim.shapeBag.push(idx);
        idx = swap;
    }
    return idx;
}

function setExpr(name, duration) {
    sim.expr = name;
    sim.exprUntil = sim.time + duration;
}

function seedBackground() {
    sim.bokeh = [];
    for (let i = 0; i < 14; i += 1) {
        sim.bokeh.push({
            x: Math.random(),
            y: Math.random(),
            r: 0.6 + Math.random() * 1.45,
            speed: 0.012 + Math.random() * 0.02,
            phase: Math.random() * Math.PI * 2,
            tw: 0.6 + Math.random() * 0.9,
            alpha: 0.16 + Math.random() * 0.28,
            deep: Math.random() < 0.35,
        });
    }
}

function spawnBubble(b) {
    b.alive = true;
    b.respawn = 0;
    b.ang = Math.random() * Math.PI * 2;
    b.dir = Math.random() < 0.5 ? -1 : 1;
    b.angVel = b.dir * (0.3 + Math.random() * 0.42);
    b.rad = 1.28 + Math.random() * 0.32;
    b.radWobble = 0.08 + Math.random() * 0.09;
    b.radSpeed = 0.55 + Math.random() * 0.5;
    b.phase = Math.random() * Math.PI * 2;
    b.r = 0.095 + Math.random() * 0.07;
    b.speed = 0.03 + Math.random() * 0.035;
    b.scale = 0.25;
    return b;
}

function seedBubbles() {
    sim.bubbles = [];
    for (let i = 0; i < BUBBLE_COUNT; i += 1) {
        const b = spawnBubble({});
        // spread the first batch out around the blob, alternating directions
        b.ang = (i / BUBBLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        b.dir = i % 2 === 0 ? 1 : -1;
        b.angVel = b.dir * (0.3 + Math.random() * 0.42);
        b.scale = 1;
        sim.bubbles.push(b);
    }
    sim.popFX = [];
}

// where a bubble is right now (screen px) — it lazily orbits the blob with a bob + radial wander
function bubblePos(b) {
    const reduce = reducedMotion();
    const R = sim.R;
    const rad = b.rad + b.radWobble * Math.sin(sim.time * b.radSpeed + b.phase);
    const ang = b.ang;
    const rr = b.r * R * (0.35 + 0.65 * (1 - Math.pow(1 - clamp(b.scale, 0, 1), 2)));
    let x = sim.cx + Math.cos(ang) * rad * R;
    let y = sim.cy + Math.sin(ang) * rad * R * 0.94
        + Math.sin(sim.time * (reduce ? 0.55 : 1.15) + b.phase * 1.3) * R * (reduce ? 0.03 : 0.075);
    x = clamp(x, rr + 4, sim.width - rr - 4);
    y = clamp(y, rr + 4, sim.height - rr - 4);
    return { x, y, r: rr, rx: 1 + 0.045 * Math.sin(sim.time * 2.2 + b.phase), ang };
}

function pointInBlob(px, py) {
    const pts = sim.points;
    const n = pts.length;
    if (n < 3) return false;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i, i += 1) {
        const a = pts[i];
        const b = pts[j];
        if (((a.y > py) !== (b.y > py)) && (px < (b.x - a.x) * (py - a.y) / (b.y - a.y) + a.x)) inside = !inside;
    }
    return inside;
}

// a visible bubble under the finger (hidden ones behind the jelly don't count)
function bubbleAt(px, py) {
    if (pointInBlob(px, py)) return null;
    let best = null;
    let bestD = Infinity;
    for (const b of sim.bubbles) {
        if (!b.alive) continue;
        const pos = bubblePos(b);
        const d = Math.hypot(px - pos.x, py - pos.y);
        const reach = Math.max(pos.r + 12, sim.R * 0.24);
        if (d <= reach && d < bestD) { bestD = d; best = b; }
    }
    return best;
}

function popBubble(b, px, py) {
    const pos = bubblePos(b);
    const x = px ?? pos.x;
    const y = py ?? pos.y;
    b.alive = false;
    b.respawn = 0.55 + Math.random() * 0.55;
    const drops = [];
    const dropCount = reducedMotion() ? 3 : 5 + Math.floor(Math.random() * 2);
    for (let i = 0; i < dropCount; i += 1) {
        const ang = (i / dropCount) * Math.PI * 2 + Math.random() * 0.8;
        const speed = 26 + Math.random() * 54;
        drops.push({
            ang,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 22,
            x: 0,
            y: 0,
            size: 1.4 + Math.random() * 2.2,
            kind: i === 0 ? 'star' : 'drop',
        });
    }
    sim.popFX.push({ x, y, r: pos.r, life: 0.55, max: 0.55, drops });
    sfxPop(0.6);
    vibrate(3);
}

function spawnAmbientHeart(px = null, py = null) {
    const pal = palette();
    const colors = ['#FFC4DE', '#FFE3A1', pal.hi, '#FFB7D5'];
    const edge = px !== null && py !== null;
    const x = edge ? px + (Math.random() - 0.5) * 26 : sim.cx + (Math.random() - 0.5) * sim.R * 1.1;
    const y = edge ? py + (Math.random() - 0.5) * 26 : sim.cy - sim.R * (0.45 + Math.random() * 0.55);
    const life = edge ? 0.7 + Math.random() * 0.4 : 2.4 + Math.random() * 1.6;
    sim.hearts.push({
        x,
        y,
        rise: edge ? 16 + Math.random() * 18 : 15 + Math.random() * 15,
        sway: 6 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        life,
        max: life,
        size: edge ? 2 + Math.random() * 2 : 2.8 + Math.random() * 2.6,
        kind: Math.random() < 0.5 ? 'heart' : Math.random() < 0.7 ? 'star' : 'dot',
        rot: (Math.random() - 0.5) * 0.7,
        color: colors[Math.floor(Math.random() * colors.length)],
    });
}

function seedSparkles() {
    const pts = sim.points;
    if (!pts.length) return;
    sim.dots = [];
    for (let i = 0; i < 16; i += 1) {
        const p = pts[Math.floor(Math.random() * pts.length)];
        const f = 0.18 + Math.random() * 0.48;
        sim.dots.push({
            nx: p.nx * f,
            ny: p.ny * f,
            r: 1.6 + Math.random() * 2.4,
            phase: Math.random() * Math.PI * 2,
            speed: 0.8 + Math.random() * 1.3,
            alpha: 0.35 + Math.random() * 0.45,
        });
    }
    const kinds = ['heart', 'star', 'heart'];
    sim.charms = kinds.map((kind, i) => {
        const angle = (i / 3) * Math.PI * 2 + 0.7;
        const idx = ((Math.round((angle / (Math.PI * 2)) * N) % N) + N) % N;
        const p = pts[idx];
        const f = 0.3 + i * 0.06;
        return {
            nx: p.nx * f,
            ny: p.ny * f,
            size: 5 + Math.random() * 2,
            kind,
            phase: Math.random() * Math.PI * 2,
            rot: (Math.random() - 0.5) * 0.8,
        };
    });
}

// Builds the normalised, mean-centred rest offsets for the current shape.
function buildRest() {
    const shape = SHAPES[sim.shapeIndex] || SHAPES[0];
    const raw = [];
    let peak = 0;
    for (let i = 0; i < N; i += 1) {
        const ang = (i / N) * Math.PI * 2;
        const value = Math.max(0.15, shape.fn(Math.cos(ang), Math.sin(ang), ang));
        raw.push(value);
        peak = Math.max(peak, value);
    }
    const extent = shape.extent || 1.08;
    const rest = [];
    let mx = 0;
    let my = 0;
    for (let i = 0; i < N; i += 1) {
        const ang = (i / N) * Math.PI * 2;
        const r = (raw[i] / peak) * extent;
        const nx = Math.cos(ang) * r;
        const ny = Math.sin(ang) * r;
        rest.push({ nx, ny });
        mx += nx;
        my += ny;
    }
    mx /= N;
    my /= N;
    const originNx = -mx;
    const originNy = -my;
    rest.forEach((p) => { p.nx -= mx; p.ny -= my; });
    return { rest, shape, originNx, originNy };
}

function applyShape(index, animate, persist = true) {
    const safeIndex = SHAPES[index] ? index : 0;
    sim.shapeIndex = safeIndex;
    const { rest, shape, originNx, originNy } = buildRest();
    const shift = shape.faceShift || [0, 0];
    sim.faceNx = originNx + shift[0];
    sim.faceNy = originNy + shift[1] + (shape.faceNudge ?? 0.03);
    if (sim.points.length !== N) {
        sim.points = rest.map((p) => ({ nx: p.nx, ny: p.ny, mx: 0, my: 0, x: 0, y: 0, vx: 0, vy: 0 }));
    } else {
        sim.points.forEach((q, i) => {
            q.nx = rest[i].nx;
            q.ny = rest[i].ny;
            q.mx = 0;
            q.my = 0;
        });
    }
    sim.pointers.clear();
    sim.bursts = [];
    sim.ripples = [];
    sim.expr = 'happy';
    sim.exprUntil = 0;
    sim.blinkUntil = 0;
    sim.blinkAt = sim.time + 2 + Math.random() * 2;
    sim.nextIdleExpr = sim.time + 3.2 + Math.random() * 2.4;
    sim.nextIdleJiggle = sim.time + 5 + Math.random() * 3;
    sim.nextHeart = sim.time + 1.6 + Math.random() * 1.6;
    sim.grabSpark = 0;

    sim.points.forEach((q) => {
        if (animate) {
            q.x = sim.cx + q.nx * sim.R * 0.84;
            q.y = sim.cy + q.ny * sim.R * 0.84;
            q.vx = q.nx * sim.R * 3.4;
            q.vy = q.ny * sim.R * 3.4;
        } else {
            q.x = sim.cx + q.nx * sim.R;
            q.y = sim.cy + q.ny * sim.R;
            q.vx = 0;
            q.vy = 0;
        }
    });
    seedSparkles();
    seedBubbles();
    if (animate) setExpr('star', 1.15);
    updateHint();
    if (persist) setStore('slimeShape', safeIndex);
}

function updateCounters() {
    const count = $('slime-squishes');
    const all = $('slime-total');
    if (count) count.textContent = String(sim.squishes);
    if (all) all.textContent = `✨ ${sim.total}`;
}

function updateSwatches() {
    document.querySelectorAll('#slime-swatches .slime-swatch').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.flavor === sim.flavor));
    });
}

function markHint() {
    if (sim.hintDimmed) return;
    sim.hintDimmed = true;
    $('slime-hint')?.classList.add('dim');
}

function updateHint() {
    const hint = $('slime-hint');
    if (!hint) return;
    hint.textContent = isMonster()
        ? 'blob monster ♡ · squish it more or fresh blob to tame it'
        : `${SHAPES[sim.shapeIndex].name} slime ♡ · squish, stretch or pinch with two fingers`;
}

function spawnBurst(x, y, count = 7, power = 1) {
    const pal = palette();
    const colors = isDark()
        ? [pal.hi, pal.edge, '#FF9EC4', '#FFE08A']
        : [pal.hi, pal.edge, '#FFC4DE', '#FFE3A1'];
    const n = reducedMotion() ? Math.ceil(count / 2) : count;
    for (let i = 0; i < n; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const speed = (30 + Math.random() * 70) * power;
        sim.bursts.push({
            x: x + (Math.random() - 0.5) * 12,
            y: y + (Math.random() - 0.5) * 12,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 18,
            life: 0.6 + Math.random() * 0.45,
            max: 1.05,
            size: 2.4 + Math.random() * 3.4,
            color: colors[Math.floor(Math.random() * colors.length)],
            kind: Math.random() < 0.4 ? 'heart' : Math.random() < 0.5 ? 'star' : 'dot',
            rot: Math.random() * Math.PI,
        });
    }
}

function addGoo(amount) {
    sim.goo = clamp(sim.goo + amount, 0, 1);
    setStore('slimeGoo', Number(sim.goo.toFixed(3)));
}

function registerSquish() {
    sim.squishes += 1;
    sim.total += 1;
    setStore('slimeSquishes', sim.total);
    updateCounters();
    markHint();
}

// ── the mold: a small, slowly relaxing memory of how the blob was last squished / stretched ──
function smoothMold(passes = 2) {
    const pts = sim.points;
    const n = pts.length;
    for (let p = 0; p < passes; p += 1) {
        const mx = pts.map((q) => q.mx);
        const my = pts.map((q) => q.my);
        for (let i = 0; i < n; i += 1) {
            const prev = (i - 1 + n) % n;
            const next = (i + 1) % n;
            pts[i].mx = mx[i] * 0.5 + (mx[prev] + mx[next]) * 0.25;
            pts[i].my = my[i] * 0.5 + (my[prev] + my[next]) * 0.25;
        }
    }
    let meanX = 0;
    let meanY = 0;
    pts.forEach((q) => { meanX += q.mx; meanY += q.my; });
    meanX /= n;
    meanY /= n;
    const limit = moldLimit();
    pts.forEach((q) => {
        q.mx -= meanX;
        q.my -= meanY;
        const mag = Math.hypot(q.mx, q.my);
        if (mag > limit) {
            q.mx = (q.mx / mag) * limit;
            q.my = (q.my / mag) * limit;
        }
    });
}

function moldPose(strength) {
    const pts = sim.points;
    const R = sim.R;
    const k = strength * (1 + 0.9 * monsterLevel()) * (reducedMotion() ? 0.6 : 1);
    pts.forEach((q) => {
        const curX = (q.x - sim.cx) / R;
        const curY = (q.y - sim.cy) / R;
        q.mx += (curX - (q.nx + q.mx)) * k;
        q.my += (curY - (q.ny + q.my)) * k;
    });
    smoothMold(2);
}

function pokeSlime(px, py, scale = 1) {
    const R = sim.R;
    const dist = Math.hypot(px - sim.cx, py - sim.cy);
    if (dist > R * 1.95) return false;
    const reduce = reducedMotion();
    const sigma = R * 0.5;
    const power = (reduce ? 130 : 250) * scale;
    const dent = POKE_DENT * scale * (1 + 1.0 * monsterLevel());
    for (const q of sim.points) {
        const ddx = q.x - px;
        const ddy = q.y - py;
        const d2 = ddx * ddx + ddy * ddy;
        const w = Math.exp(-d2 / (2 * sigma * sigma));
        if (w < 0.02) continue;
        const towardX = sim.cx - q.x;
        const towardY = sim.cy - q.y;
        const len = Math.hypot(towardX, towardY) || 1;
        q.vx += (towardX / len) * power * w;
        q.vy += (towardY / len) * power * w;
        // leave a tiny dent in the mold
        q.mx += (towardX / len) * dent * w;
        q.my += (towardY / len) * dent * w;
    }
    smoothMold(1);
    sim.ripples.push({ x: px, y: py, r: R * 0.06, grow: R * 1.15 * Math.min(1, scale + 0.15), life: 0.55, max: 0.55, width: Math.max(2, R * 0.034) });
    sim.ripples.push({ x: px, y: py, r: R * 0.04, grow: R * 0.8 * Math.min(1, scale + 0.15), life: 0.7, max: 0.7, width: Math.max(1.6, R * 0.024) });
    spawnBurst(px, py, scale < 0.8 ? 3 : 5, 0.7 * scale);
    return true;
}

// a press has moved far enough: that finger now grabs its own little patch of the boundary
function startGrab(p) {
    const pts = sim.points;
    let best = 0;
    let bestDist = Infinity;
    pts.forEach((q, i) => {
        const d = Math.hypot(q.x - p.startX, q.y - p.startY);
        if (d < bestDist) { bestDist = d; best = i; }
    });
    const grabbable = [];
    [[0, 1], [1, 0.62], [-1, 0.62], [2, 0.28], [-2, 0.28]].forEach(([offset, weight]) => {
        grabbable.push({ i: (best + offset + N) % N, w: weight });
    });
    p.mode = 'grab';
    p.points = grabbable;
    // rest direction of the grabbed spot (used to keep two fingers from pushing through each other)
    const ax = pts[best].x - sim.cx;
    const ay = pts[best].y - sim.cy;
    const len = Math.hypot(ax, ay) || 1;
    p.ux = ax / len;
    p.uy = ay / len;
}

function updateSlime(dt) {
    const pts = sim.points;
    const n = pts.length;
    if (!n) return;
    const R = sim.R;
    const cx = sim.cx;
    const cy = sim.cy;
    const reduce = reducedMotion();
    const kHome = reduce ? 125 : 94;
    const kNb = reduce ? 55 : 68;
    const damp = reduce ? 9 : 3.0;
    const sub = 2;
    const h = dt / sub;
    const pointers = [...sim.pointers.values()];
    const grabs = pointers.filter((p) => p.mode === 'grab');
    const presses = pointers.filter((p) => p.mode === 'press');
    const hasGrab = grabs.length > 0;
    const hasPress = presses.length > 0;
    // each grabbing finger pulls its own patch; with two fingers, neither target can be pushed
    // past the middle (so pinching squishes into a waist instead of turning the blob inside-out)
    const grabTargets = grabs.map((p) => {
        let tx = p.x;
        let ty = p.y;
        if (grabs.length > 1) {
            const pr = (tx - cx) * p.ux + (ty - cy) * p.uy;
            const minProj = R * 0.18;
            if (pr < minProj) {
                tx += p.ux * (minProj - pr);
                ty += p.uy * (minProj - pr);
            }
        }
        return { x: tx, y: ty, points: p.points };
    });
    const monsterRate = monsterLevel();
    const moldDecay = Math.exp(-(MOLD_DECAY * (1 - 0.9 * monsterRate)) * dt);

    for (let s = 0; s < sub; s += 1) {
        for (let i = 0; i < n; i += 1) {
            const q = pts[i];
            const breath = reduce ? 1 : 1 + 0.016 * Math.sin(sim.time * 1.25 + i * 0.35);
            const rx = cx + (q.nx + q.mx) * R * breath;
            const ry = cy + (q.ny + q.my) * R * breath;
            let ax = (rx - q.x) * kHome;
            let ay = (ry - q.y) * kHome;
            const prev = pts[(i - 1 + n) % n];
            const next = pts[(i + 1) % n];
            ax += ((prev.x + next.x) * 0.5 - q.x) * kNb;
            ay += ((prev.y + next.y) * 0.5 - q.y) * kNb;
            for (const g of grabTargets) {
                for (const gp of g.points) {
                    if (gp.i === i) {
                        ax += (g.x - q.x) * 310 * gp.w;
                        ay += (g.y - q.y) * 310 * gp.w;
                    }
                }
            }
            for (const pr of presses) {
                const ddx = q.x - pr.x;
                const ddy = q.y - pr.y;
                const w = Math.exp(-(ddx * ddx + ddy * ddy) / (2 * (R * 0.58) * (R * 0.58)));
                ax += (pr.x - q.x) * 84 * w;
                ay += (pr.y - q.y) * 84 * w;
            }
            q.vx += ax * h;
            q.vy += ay * h;
            const f = Math.exp(-damp * h);
            q.vx *= f;
            q.vy *= f;
        }
        for (let i = 0; i < n; i += 1) {
            const q = pts[i];
            q.x += q.vx * h;
            q.y += q.vy * h;
        }
    }

    // slowly forget the old mold so the blob always finds its way home (monsters cling on longer)
    for (let i = 0; i < n; i += 1) {
        pts[i].mx *= moldDecay;
        pts[i].my *= moldDecay;
    }

    // goo slowly calms down; crossing the threshold flips the blob-monster reveal
    if (sim.goo > 0) sim.goo = Math.max(0, sim.goo - GOO_DECAY * dt);
    const monsterNow = isMonster();
    if (monsterNow !== sim.wasMonster) {
        sim.wasMonster = monsterNow;
        updateHint();
        if (monsterNow) {
            sfxSquelch(1.05);
            vibrate([8, 24, 12]);
            spawnBurst(sim.cx, sim.cy - sim.R * 0.2, 10, 1.05);
            setStore('slimeGoo', Number(sim.goo.toFixed(3)));
        }
    }

    // sparkle bursts
    for (let i = sim.bursts.length - 1; i >= 0; i -= 1) {
        const b = sim.bursts[i];
        b.life -= dt;
        if (b.life <= 0) { sim.bursts.splice(i, 1); continue; }
        b.vy += 40 * dt;
        b.vx *= Math.exp(-1.5 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
    }

    // soft touch ripples (pokes)
    for (let i = sim.ripples.length - 1; i >= 0; i -= 1) {
        sim.ripples[i].life -= dt;
        if (sim.ripples[i].life <= 0) sim.ripples.splice(i, 1);
    }

    // soapy bubbles: slow orbit around the blob, pop-in after a respawn
    for (const b of sim.bubbles) {
        if (b.alive) {
            if (!reduce) b.ang += b.angVel * dt;
            if (b.scale < 1) b.scale = Math.min(1, b.scale + dt * 3.4);
        } else {
            b.respawn -= dt;
            if (b.respawn <= 0) spawnBubble(b);
        }
    }
    // popped bubble rings + droplets
    for (let i = sim.popFX.length - 1; i >= 0; i -= 1) {
        const fx = sim.popFX[i];
        fx.life -= dt;
        if (fx.life <= 0) { sim.popFX.splice(i, 1); continue; }
        for (const d of fx.drops) {
            d.vy += 60 * dt;
            d.vx *= Math.exp(-1.3 * dt);
            d.x += d.vx * dt;
            d.y += d.vy * dt;
        }
    }

    // floating hearts & stars drifting up from the blob
    for (let i = sim.hearts.length - 1; i >= 0; i -= 1) {
        const ht = sim.hearts[i];
        ht.life -= dt;
        if (ht.life <= 0) { sim.hearts.splice(i, 1); continue; }
        ht.y -= ht.rise * dt * (reduce ? 0.55 : 1);
        ht.x += Math.sin(sim.time * 1.3 + ht.phase) * ht.sway * dt;
    }
    if (sim.time > sim.nextHeart) {
        if (sim.hearts.length < 12) spawnAmbientHeart();
        sim.nextHeart = sim.time + (reduce ? 7 : 2.9) + Math.random() * (reduce ? 3 : 2.6);
    }

    // sparkle trail at the fingertips while stretching
    if (hasGrab && !reduce) {
        sim.grabSpark -= dt;
        if (sim.grabSpark <= 0) {
            sim.grabSpark = 0.13 + Math.random() * 0.09;
            grabs.forEach((g) => spawnAmbientHeart(g.x, g.y));
        }
    } else {
        sim.grabSpark = 0.05;
    }

    // now and then the blob does a tiny contented jelly jiggle all by itself
    if (sim.time > sim.nextIdleJiggle) {
        sim.nextIdleJiggle = sim.time + 5 + Math.random() * 3.5;
        if (sim.pointers.size === 0 && !reduce) {
            const wave = 2 + Math.floor(Math.random() * 2);
            const phase = Math.random() * Math.PI * 2;
            const amp = R * 1.25;
            for (let i = 0; i < n; i += 1) {
                const q = pts[i];
                const s = Math.sin((i / n) * Math.PI * 2 * wave + phase);
                q.vx += q.nx * s * amp;
                q.vy += q.ny * s * amp;
            }
            if (Math.random() < 0.7) spawnAmbientHeart();
        }
    }

    // how squished is it right now? (drives the face + wobble expression)
    let def = 0;
    for (let i = 0; i < n; i += 1) {
        const q = pts[i];
        def += Math.hypot(q.x - (cx + (q.nx + q.mx) * R), q.y - (cy + (q.ny + q.my) * R));
    }
    def = def / n / R;
    const squish = clamp(def * 2.8 + (hasPress ? 0.32 : 0) + (hasGrab ? 0.5 : 0), 0, 1);
    sim.squish = squish;

    // gaze eases toward the pointer, then drifts back to centre
    if (sim.time > sim.lookUntil) {
        sim.lookTX = 0;
        sim.lookTY = 0;
    }
    const ease = Math.min(1, dt * 10);
    sim.lookX += (sim.lookTX - sim.lookX) * ease;
    sim.lookY += (sim.lookTY - sim.lookY) * ease;

    // expression state machine
    if (hasGrab) {
        sim.expr = 'stretch';
    } else if (hasPress) {
        sim.expr = 'squish';
    } else if (sim.time < sim.exprUntil) {
        // keep the forced expression (star / surprised / cheer / wink / tongue …)
    } else if (sim.time < sim.blinkUntil) {
        sim.expr = 'blink';
    } else if (sim.time > sim.nextIdleExpr) {
        const pool = ['cheer', 'wink', 'tongue', 'cozy', 'cheer', 'star', 'cozy'];
        sim.expr = pool[Math.floor(Math.random() * pool.length)];
        sim.exprUntil = sim.time + 0.9 + Math.random() * 0.5;
        sim.nextIdleExpr = sim.time + 4.5 + Math.random() * 4.5;
    } else if (sim.time > sim.blinkAt) {
        sim.blinkUntil = sim.time + 0.13;
        sim.blinkAt = sim.time + 2.4 + Math.random() * 2.8;
        sim.expr = 'blink';
    } else if (squish > 0.55) {
        sim.expr = 'squish';
    } else {
        sim.expr = 'happy';
    }
}

function heartPath(c, x, y, size) {
    const s = size;
    c.beginPath();
    c.moveTo(x, y + s * 0.38);
    c.bezierCurveTo(x - s * 0.62, y - s * 0.02, x - s * 0.46, y - s * 0.58, x, y - s * 0.22);
    c.bezierCurveTo(x + s * 0.46, y - s * 0.58, x + s * 0.62, y - s * 0.02, x, y + s * 0.38);
    c.closePath();
}

function starPath(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 8; i += 1) {
        const rad = i % 2 === 0 ? r : r * 0.4;
        const ang = -Math.PI / 2 + (i * Math.PI) / 4;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
}

function blobPath(c, pts) {
    const n = pts.length;
    if (!n) return;
    let m = { x: (pts[n - 1].x + pts[0].x) / 2, y: (pts[n - 1].y + pts[0].y) / 2 };
    c.beginPath();
    c.moveTo(m.x, m.y);
    for (let i = 0; i < n; i += 1) {
        const p = pts[i];
        const next = pts[(i + 1) % n];
        m = { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 };
        c.quadraticCurveTo(p.x, p.y, m.x, m.y);
    }
    c.closePath();
}

function drawFace(c, x, y, R, pal, expr, lookX, lookY) {
    const eyeDx = R * 0.2;
    const lx = lookX * R * 0.04;
    const ly = lookY * R * 0.024;
    const eyeX = x + lx;
    const eyeY = y - R * 0.04 + ly;
    const lw = Math.max(2.2, R * 0.036);
    const dotR = Math.max(2.4, R * 0.052);
    const leftX = eyeX - eyeDx;
    const rightX = eyeX + eyeDx;

    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = pal.face;
    c.fillStyle = pal.face;

    const drawDot = (ex, ey, rr) => {
        c.fillStyle = pal.face;
        c.beginPath();
        c.arc(ex, ey, rr, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = pal.glint;
        c.beginPath();
        c.arc(ex - rr * 0.32, ey - rr * 0.34, rr * 0.34, 0, Math.PI * 2);
        c.fill();
    };
    const drawChevron = (ex, ey, side, s) => {
        c.beginPath();
        c.moveTo(ex + side * s, ey - s);
        c.lineTo(ex - side * s * 0.75, ey);
        c.lineTo(ex + side * s, ey + s);
        c.stroke();
    };
    const drawArcEye = (ex, ey, s) => { // happy closed eye ∩
        c.beginPath();
        c.arc(ex, ey + s * 0.55, s, Math.PI * 1.12, Math.PI * 1.88);
        c.stroke();
    };
    const drawSparkleEye = (ex, ey, s) => {
        c.fillStyle = pal.face;
        c.beginPath();
        for (let i = 0; i < 8; i += 1) {
            const rad = i % 2 === 0 ? s : s * 0.34;
            const ang = -Math.PI / 2 + (i * Math.PI) / 4;
            const px = ex + Math.cos(ang) * rad;
            const py = ey + Math.sin(ang) * rad;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
    };

    c.lineWidth = lw;
    if (expr === 'squish') {
        drawChevron(leftX, eyeY, 1, R * 0.07);
        drawChevron(rightX, eyeY, -1, R * 0.07);
    } else if (expr === 'stretch' || expr === 'cheer' || expr === 'cozy') {
        const s = expr === 'stretch' ? R * 0.082 : expr === 'cozy' ? R * 0.07 : R * 0.075;
        drawArcEye(leftX, eyeY, s);
        drawArcEye(rightX, eyeY, s);
    } else if (expr === 'star') {
        drawSparkleEye(leftX, eyeY, R * 0.095);
        drawSparkleEye(rightX, eyeY, R * 0.095);
    } else if (expr === 'blink') {
        [leftX, rightX].forEach((ex) => {
            c.beginPath();
            c.moveTo(ex - R * 0.065, eyeY);
            c.quadraticCurveTo(ex, eyeY + R * 0.045, ex + R * 0.065, eyeY);
            c.stroke();
        });
    } else if (expr === 'wink') {
        drawDot(leftX, eyeY, dotR);
        drawArcEye(rightX, eyeY, R * 0.075);
    } else if (expr === 'surprised') {
        drawDot(leftX, eyeY, dotR * 1.22);
        drawDot(rightX, eyeY, dotR * 1.22);
    } else {
        drawDot(leftX, eyeY, dotR);
        drawDot(rightX, eyeY, dotR);
    }

    // blush
    c.fillStyle = pal.blush;
    c.beginPath();
    c.ellipse(x - R * 0.35, y + R * 0.09, R * 0.105, R * 0.058, 0, 0, Math.PI * 2);
    c.ellipse(x + R * 0.35, y + R * 0.09, R * 0.105, R * 0.058, 0, 0, Math.PI * 2);
    c.fill();
    // tiny glossy blush streaks
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.6)';
    c.lineWidth = Math.max(1.1, R * 0.014);
    c.lineCap = 'round';
    [-1, 1].forEach((side) => {
        const bx = x + side * R * 0.35;
        const by = y + R * 0.09;
        [-0.04, 0.04].forEach((off) => {
            c.beginPath();
            c.moveTo(bx + R * (off - 0.016), by + R * 0.02);
            c.lineTo(bx + R * (off + 0.016), by - R * 0.02);
            c.stroke();
        });
    });
    c.restore();

    // mouth
    const mouthY = y + R * 0.055;
    const drawOpenMouth = () => {
        c.save();
        c.beginPath();
        c.moveTo(x - R * 0.13, mouthY + R * 0.02);
        c.quadraticCurveTo(x, mouthY + R * 0.33, x + R * 0.13, mouthY + R * 0.02);
        c.closePath();
        c.fillStyle = pal.face;
        c.fill();
        c.clip();
        c.fillStyle = '#FF8FB5';
        c.beginPath();
        c.ellipse(x, mouthY + R * 0.2, R * 0.075, R * 0.05, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
    };

    c.lineWidth = Math.max(2, R * 0.03);
    c.strokeStyle = pal.face;
    if (expr === 'squish' || expr === 'surprised') {
        c.beginPath();
        c.arc(x, y + R * 0.12, R * 0.068, 0, Math.PI * 2);
        c.stroke();
    } else if (expr === 'stretch' || expr === 'cheer' || expr === 'star') {
        drawOpenMouth();
    } else if (expr === 'tongue') {
        c.beginPath();
        c.arc(x, mouthY, R * 0.14, 0.22 * Math.PI, 0.78 * Math.PI);
        c.stroke();
        c.fillStyle = '#FF8FB5';
        c.beginPath();
        c.ellipse(x + R * 0.01, y + R * 0.175, R * 0.06, R * 0.052, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = pal.face;
        c.lineWidth = Math.max(1.4, R * 0.02);
        c.beginPath();
        c.moveTo(x + R * 0.01, y + R * 0.16);
        c.lineTo(x + R * 0.01, y + R * 0.2);
        c.stroke();
    } else {
        c.beginPath();
        c.arc(x, mouthY, R * 0.14, 0.22 * Math.PI, 0.78 * Math.PI);
        c.stroke();
    }
    c.restore();
}

function drawBackdrop(pal) {
    const w = sim.width;
    const h = sim.height;
    const R = sim.R;
    const t = sim.time;
    const reduce = reducedMotion();

    // dreamy slow-drifting colour clouds
    ctx.save();
    const cloudA = ctx.createRadialGradient(
        sim.cx + Math.sin(t * 0.17) * w * 0.22,
        sim.cy - R * 1.35 + Math.cos(t * 0.14) * R * 0.3,
        0,
        sim.cx + Math.sin(t * 0.17) * w * 0.22,
        sim.cy - R * 1.35 + Math.cos(t * 0.14) * R * 0.3,
        Math.max(w, h) * 0.55,
    );
    cloudA.addColorStop(0, pal.mid);
    cloudA.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = isDark() ? 0.2 : 0.22;
    ctx.fillStyle = cloudA;
    ctx.fillRect(0, 0, w, h);
    const cloudB = ctx.createRadialGradient(
        sim.cx - w * 0.32 + Math.cos(t * 0.19) * w * 0.1,
        sim.cy + h * 0.34 + Math.sin(t * 0.16) * h * 0.05,
        0,
        sim.cx - w * 0.32 + Math.cos(t * 0.19) * w * 0.1,
        sim.cy + h * 0.34 + Math.sin(t * 0.16) * h * 0.05,
        Math.max(w, h) * 0.46,
    );
    cloudB.addColorStop(0, isDark() ? '#FF9EC4' : '#FFD7EA');
    cloudB.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = isDark() ? 0.13 : 0.3;
    ctx.fillStyle = cloudB;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // twinkling bokeh dust drifting gently upward
    ctx.save();
    for (const b of sim.bokeh) {
        const drift = reduce ? 0 : t * b.speed;
        const yWrap = ((b.y - drift) % 1 + 1) % 1;
        const px = b.x * w + Math.sin(t * 0.22 + b.phase) * 10;
        const py = yWrap * h;
        const tw = 0.55 + 0.45 * Math.sin(t * b.tw + b.phase);
        ctx.globalAlpha = clamp(b.alpha * (0.35 + 0.65 * tw), 0, 1);
        ctx.fillStyle = b.deep
            ? (isDark() ? '#FFD3EA' : '#F3A9CE')
            : (isDark() ? pal.mid : '#9CCBF0');
        ctx.beginPath();
        ctx.arc(px, py, b.r * (0.85 + 0.25 * tw), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // soapy bubbles orbiting the blob (they can be popped!)
    ctx.save();
    for (const b of sim.bubbles) {
        if (!b.alive) continue;
        const pos = bubblePos(b);
        const rr = pos.r;
        if (rr < 1) continue;
        const rx = rr * pos.rx;
        const ry = rr / pos.rx;
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = pal.hi;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.48;
        ctx.strokeStyle = pal.edge;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(b.ang * 0.6 + b.phase);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.4, rr * 0.17);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.64, ry * 0.64, 0, Math.PI * 1.05, Math.PI * 1.42);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(rx * 0.34, ry * 0.34, rr * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();

    // popped bubbles: a soft ring + droplets drifting down
    ctx.save();
    for (const fx of sim.popFX) {
        const k = clamp(fx.life / fx.max, 0, 1);
        const grow = 1 - (1 - k) * (1 - k);
        ctx.globalAlpha = k * 0.75;
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = Math.max(1.4, fx.r * 0.16 * k);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.r * (1 + grow * 0.9), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = k * 0.45;
        ctx.strokeStyle = pal.edge;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.r * (1 + grow * 1.35), 0, Math.PI * 2);
        ctx.stroke();
        for (const d of fx.drops) {
            const dx = fx.x + d.x;
            const dy = fx.y + d.y;
            ctx.globalAlpha = clamp(k * 1.3, 0, 1);
            ctx.fillStyle = '#FFFFFF';
            if (d.kind === 'star') {
                starPath(ctx, dx, dy, d.size * 1.5 * (0.6 + 0.4 * k));
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(dx, dy, d.size * (0.55 + 0.45 * k), 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = clamp(k * 1.3, 0, 1) * 0.6;
                ctx.strokeStyle = pal.edge;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    }
    ctx.restore();
}

function drawSlime() {
    if (!ctx) return;
    const w = sim.width;
    const h = sim.height;
    const pal = palette();
    const R = sim.R;
    const pts = sim.points;
    const n = pts.length;
    ctx.clearRect(0, 0, w, h);

    // backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, pal.bgTop);
    bg.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    drawBackdrop(pal);
    const glow = ctx.createRadialGradient(sim.cx, sim.cy, R * 0.2, sim.cx, sim.cy, R * 2.3);
    glow.addColorStop(0, pal.mid);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = isDark() ? 0.16 : 0.28;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    if (!n) return;

    // blob mean, bounds + affine map (rest space incl. mold -> current space) for the stuff inside
    let mx = 0;
    let my = 0;
    for (const q of pts) { mx += q.x; my += q.y; }
    mx /= n; my /= n;
    let sxx = 0; let sxy = 0; let syy = 0;
    let dxx = 0; let dxy = 0; let dyx = 0; let dyy = 0;
    let minX = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (const q of pts) {
        const dx = q.x - mx;
        const dy = q.y - my;
        const rx = (q.nx + q.mx) * R;
        const ry = (q.ny + q.my) * R;
        sxx += rx * rx; sxy += rx * ry; syy += ry * ry;
        dxx += dx * rx; dxy += dx * ry; dyx += dy * rx; dyy += dy * ry;
        if (q.x < minX) minX = q.x;
        if (q.x > maxX) maxX = q.x;
        if (q.y > maxY) maxY = q.y;
    }
    let m00 = 1; let m01 = 0; let m10 = 0; let m11 = 1;
    const det = sxx * syy - sxy * sxy;
    if (Math.abs(det) > 1e-4) {
        m00 = clamp((dxx * syy - dxy * sxy) / det, 0.25, 2.4);
        m01 = clamp((dxy * sxx - dxx * sxy) / det, -1.4, 1.4);
        m10 = clamp((dyx * syy - dyy * sxy) / det, -1.4, 1.4);
        m11 = clamp((dyy * sxx - dyx * sxy) / det, 0.25, 2.4);
    }
    const mapX = (nx, ny) => mx + (m00 * nx + m01 * ny) * R;
    const mapY = (nx, ny) => my + (m10 * nx + m11 * ny) * R;

    // soft shadow under the blob
    ctx.save();
    ctx.fillStyle = pal.shadow;
    ctx.beginPath();
    ctx.ellipse((minX + maxX) / 2, maxY + R * 0.12, (maxX - minX) * 0.46, R * 0.155, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // body
    ctx.save();
    blobPath(ctx, pts);
    const fill = ctx.createRadialGradient(mx - R * 0.3, my - R * 0.36, R * 0.08, mx, my, R * 1.28);
    fill.addColorStop(0, pal.hi);
    fill.addColorStop(0.52, pal.mid);
    fill.addColorStop(1, pal.deep);
    ctx.fillStyle = fill;
    ctx.shadowColor = pal.shadow;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.clip();

    // inner bottom depth
    const depth = ctx.createLinearGradient(0, my - R, 0, my + R * 1.1);
    depth.addColorStop(0.5, 'rgba(255,255,255,0)');
    depth.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = depth;
    ctx.fillRect(mx - R * 2.5, my - R * 2.5, R * 5, R * 5);

    // glitter specks
    for (const d of sim.dots) {
        const tw = 0.5 + 0.5 * Math.sin(sim.time * (1.2 + d.speed) + d.phase);
        ctx.globalAlpha = d.alpha * (0.45 + 0.55 * tw);
        ctx.fillStyle = pal.hi;
        ctx.beginPath();
        ctx.arc(mapX(d.nx, d.ny), mapY(d.nx, d.ny), d.r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // little charms (hearts & stars) floating inside
    for (const ch of sim.charms) {
        const cx = mapX(ch.nx, ch.ny);
        const cy = mapY(ch.nx, ch.ny);
        const pulse = 1 + 0.08 * Math.sin(sim.time * 1.4 + ch.phase);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ch.rot + 0.15 * Math.sin(sim.time * 0.8 + ch.phase));
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = ch.kind === 'heart' ? pal.gloss : '#FFE6A6';
        if (ch.kind === 'heart') heartPath(ctx, 0, 0, ch.size * pulse * 2);
        else starPath(ctx, 0, 0, ch.size * pulse);
        ctx.fill();
        ctx.restore();
    }
    ctx.globalAlpha = 1;

    // soft ripples spreading from each poke
    for (const rp of sim.ripples) {
        const k = clamp(rp.life / rp.max, 0, 1);
        const rr = rp.r + rp.grow * (1 - (1 - k) * (1 - k));
        ctx.save();
        ctx.globalAlpha = k * 0.55;
        ctx.strokeStyle = pal.gloss;
        ctx.lineWidth = rp.width * (0.35 + 0.65 * k);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // big glossy highlight + a tiny breathing twinkle
    ctx.save();
    ctx.fillStyle = pal.gloss;
    ctx.beginPath();
    ctx.ellipse(mx - R * 0.34, my - R * 0.4, R * 0.3, R * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.glossSoft;
    ctx.beginPath();
    ctx.arc(mx - R * 0.08, my - R * 0.56, R * 0.052, 0, Math.PI * 2);
    ctx.fill();
    const twinkle = 0.65 + 0.35 * Math.sin(sim.time * 2.1);
    ctx.globalAlpha = 0.9 * twinkle;
    ctx.fillStyle = pal.gloss;
    starPath(ctx, mx - R * 0.55, my - R * 0.32, R * 0.078 * (0.78 + 0.22 * twinkle));
    ctx.fill();
    ctx.restore();

    // lower rim sheen
    ctx.save();
    ctx.strokeStyle = pal.glossSoft;
    ctx.lineWidth = Math.max(2.5, R * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(mx, my, R * 0.64, 0.32, 1.1);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // outline
    ctx.save();
    blobPath(ctx, pts);
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = Math.max(2, R * 0.028);
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.restore();

    // face
    drawFace(ctx, mx + sim.faceNx * R, my + sim.faceNy * R, R, pal, sim.expr, sim.lookX, sim.lookY);

    // soft floating hearts & stars
    for (const ht of sim.hearts) {
        const k = clamp(ht.life / ht.max, 0, 1);
        const born = 1 - k;
        const a = Math.min(1, born * 5) * Math.min(1, k * 2.2);
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        ctx.translate(ht.x, ht.y);
        ctx.rotate(ht.rot + Math.sin(sim.time * 1.2 + ht.phase) * 0.28);
        ctx.fillStyle = ht.color;
        const sz = ht.size * (0.55 + 0.45 * Math.min(1, born * 4));
        if (ht.kind === 'heart') heartPath(ctx, 0, 0, sz * 2);
        else if (ht.kind === 'star') { starPath(ctx, 0, 0, sz * 1.25); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(0, 0, sz * 0.7, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    }

    // sparkle bursts
    for (const b of sim.bursts) {
        const a = clamp(b.life / b.max, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot + (1 - a) * 1.6);
        ctx.fillStyle = b.color;
        if (b.kind === 'heart') heartPath(ctx, 0, 0, b.size * 2.1);
        else if (b.kind === 'star') starPath(ctx, 0, 0, b.size * 1.3);
        else { ctx.beginPath(); ctx.arc(0, 0, b.size * 0.6, 0, Math.PI * 2); }
        ctx.fill();
        ctx.restore();
    }
}

function slimeLoop(ts) {
    if (!sim.running) return;
    if (!sim.last) sim.last = ts;
    const dt = clamp((ts - sim.last) / 1000, 0.001, 0.04);
    sim.last = ts;
    sim.time += dt;
    updateSlime(dt);
    drawSlime();
    state.slimeLoopId = requestAnimationFrame(slimeLoop);
}

export function resizeSlime() {
    if (!canvas || !ctx) return;
    const wrap = canvas.parentElement;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, Math.round(rect.width || 320));
    const h = Math.max(220, Math.round(rect.height || 360));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const oldR = sim.R;
    const oldCx = sim.cx;
    const oldCy = sim.cy;
    const hadPoints = sim.points.length === N;
    sim.width = w;
    sim.height = h;
    sim.dpr = dpr;
    sim.cx = w / 2;
    sim.cy = h / 2;
    sim.R = clamp(Math.min(w, h) * 0.25, 60, 140);

    if (!hadPoints) {
        applyShape(sim.shapeIndex, false, false);
    } else {
        const ratio = sim.R / oldR;
        sim.points.forEach((q) => {
            q.x = sim.cx + (q.x - oldCx) * ratio;
            q.y = sim.cy + (q.y - oldCy) * ratio;
            q.vx *= ratio;
            q.vy *= ratio;
        });
    }
}

export function startSlime() {
    stopSlime();
    sim.total = Number(getStore('slimeSquishes', 0)) || 0;
    sim.squishes = 0;
    sim.time = 0;
    sim.last = 0;
    sim.hintDimmed = false;
    sim.squish = 0;
    sim.lookX = 0;
    sim.lookY = 0;
    sim.lookTX = 0;
    sim.lookTY = 0;
    sim.lookUntil = 0;
    sim.goo = clamp(Number(getStore('slimeGoo', 0)) || 0, 0, 1);
    sim.wasMonster = isMonster();
    sim.hearts = [];
    sim.ripples = [];
    sim.bursts = [];
    sim.pointers.clear();
    sim.grabSpark = 0;
    seedBackground();
    const saved = getStore('slimeFlavor', 'blue');
    sim.flavor = FLAVORS.includes(saved) ? saved : 'blue';
    const savedShape = Number(getStore('slimeShape', 0));
    sim.shapeIndex = SHAPES[savedShape] ? savedShape : 0;
    resizeSlime();
    applyShape(sim.shapeIndex, false, false);
    $('slime-hint')?.classList.remove('dim');
    updateSwatches();
    updateCounters();
    sim.running = true;
    drawSlime();
    state.slimeLoopId = requestAnimationFrame(slimeLoop);
}

export function stopSlime() {
    sim.running = false;
    sim.pointers.clear();
    if (sim.goo > 0) setStore('slimeGoo', Number(sim.goo.toFixed(3)));
    if (state.slimeLoopId) {
        cancelAnimationFrame(state.slimeLoopId);
        state.slimeLoopId = null;
    }
}

function setFlavor(flavor, silent = false) {
    if (!FLAVORS.includes(flavor) || flavor === sim.flavor) return;
    sim.flavor = flavor;
    setStore('slimeFlavor', flavor);
    updateSwatches();
    sim.points.forEach((q) => {
        const dx = q.x - sim.cx;
        const dy = q.y - sim.cy;
        const len = Math.hypot(dx, dy) || 1;
        q.vx += (dx / len) * 46;
        q.vy += (dy / len) * 46;
    });
    spawnBurst(sim.cx, sim.cy - sim.R * 0.3, 6, 0.8);
    setExpr('cheer', 0.85);
    if (!silent) {
        vibrate(6);
        sfxSquelch(0.75);
        sfxChime(988, { gain: 0.035, dur: 0.9, when: 0.08 });
    }
}

function freshBlob() {
    const next = nextShapeIndex();
    // a fresh blob is a clean, cute blob again: the goo (and any monster features) reset
    sim.goo = 0;
    sim.wasMonster = false;
    setStore('slimeGoo', 0);
    applyShape(next, true, true);
    sim.hintDimmed = false;
    $('slime-hint')?.classList.remove('dim');
    spawnBurst(sim.cx, sim.cy - sim.R * 0.25, 12, 1.1);
    for (let i = 0; i < 3; i += 1) spawnAmbientHeart();
    toast(`fresh ${SHAPES[next].name} ♡`);
    vibrate([6, 22, 10]);
    sfxSquelch(0.85);
    sfxChime(1318, { gain: 0.04, dur: 1.1, when: 0.06 });
}

export function setupSlime() {
    canvas = $('slime-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const localPoint = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const updateLook = (pt) => {
        sim.lookTX = clamp((pt.x - sim.cx) / (sim.R * 1.7), -1, 1);
        sim.lookTY = clamp((pt.y - sim.cy) / (sim.R * 1.7), -1, 1);
        sim.lookUntil = sim.time + 2.4;
    };

    canvas.addEventListener('pointerdown', (e) => {
        if (state.currentScreen !== 'slime') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const pt = localPoint(e);
        if (e.pointerType !== 'mouse') e.preventDefault();
        updateLook(pt);
        // a visible bubble under the finger pops first (hidden ones behind the jelly stay safe)
        const bub = bubbleAt(pt.x, pt.y);
        if (bub) {
            popBubble(bub, pt.x, pt.y);
            return;
        }
        if (sim.pointers.has(e.pointerId) || sim.pointers.size >= 2) return;
        const second = sim.pointers.size >= 1;
        if (!pokeSlime(pt.x, pt.y, second ? 0.55 : 1)) return;
        sim.pointers.set(e.pointerId, {
            id: e.pointerId,
            x: pt.x,
            y: pt.y,
            startX: pt.x,
            startY: pt.y,
            mode: 'press',
            points: [],
            ux: 0,
            uy: 0,
            order: ++sim.pointerSeq,
        });
        try { canvas.setPointerCapture(e.pointerId); } catch { /* not fatal */ }
        if (!second) setExpr('surprised', 0.3);
        registerSquish();
        addGoo(GOO_POKE);
        sfxSquelch(second ? 0.72 : 0.9);
        vibrate(second ? 3 : 5);
    });

    canvas.addEventListener('pointermove', (e) => {
        const pt = localPoint(e);
        if (state.currentScreen === 'slime') updateLook(pt);
        const p = sim.pointers.get(e.pointerId);
        if (!p) return;
        p.x = pt.x;
        p.y = pt.y;
        if (p.mode === 'press') {
            const moved = Math.hypot(pt.x - p.startX, pt.y - p.startY);
            if (moved > 12) startGrab(p);
        }
    });

    const release = (e) => {
        const p = sim.pointers.get(e.pointerId);
        if (!p) return;
        sim.pointers.delete(e.pointerId);
        try {
            if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        } catch { /* ignore */ }
        if (p.mode === 'grab') {
            moldPose(STRETCH_CAPTURE);
            addGoo(GOO_STRETCH);
            sfxSquelch(0.7);
            vibrate([4, 16, 6]);
            spawnBurst(sim.cx, sim.cy - sim.R * 0.4, 8, 0.9);
        } else {
            setExpr('surprised', 0.32);
            moldPose(PRESS_CAPTURE);
            addGoo(GOO_PRESS);
        }
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    window.addEventListener('blur', () => {
        sim.pointers.clear();
    });
    canvas.addEventListener('pointerleave', () => {
        if (sim.pointers.size === 0) {
            sim.lookTX = 0;
            sim.lookTY = 0;
        }
    });
    canvas.addEventListener('touchmove', (e) => {
        if (state.currentScreen === 'slime') e.preventDefault();
    }, { passive: false });

    document.querySelectorAll('#slime-swatches .slime-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (state.currentScreen !== 'slime') return;
            setFlavor(btn.dataset.flavor);
        });
    });

    $('slime-reset')?.addEventListener('click', () => {
        if (state.currentScreen !== 'slime') return;
        freshBlob();
    });

    $('slime-back-btn')?.addEventListener('click', () => {
        stopSlime();
        showScreen('home');
    });
}
