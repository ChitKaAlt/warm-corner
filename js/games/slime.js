// squishy slime ♡ — poke, press or drag a wobbly soft-body blob in her favourite colours.
// "fresh blob" deals a new rest shape (30 shapes, shuffled bag); the blob keeps a gentle memory
// of every squish/stretch (a slowly relaxing "mold") and has a bunch of little expressions.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxSquelch } from '../lib/sfx.js';

const N = 40;
const FLAVORS = ['blue', 'pink', 'purple'];
const MOLD_MAX = 0.13;
const MOLD_DECAY = 0.03;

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
    down: false,
    pointerId: null,
    press: null,
    pressing: false,
    grab: null,
    startPoint: null,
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
};

let canvas = null;
let ctx = null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDark = () => document.documentElement.dataset.theme === 'dark';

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
    sim.down = false;
    sim.pressing = false;
    sim.grab = null;
    sim.press = null;
    sim.startPoint = null;
    sim.pointerId = null;
    sim.bursts = [];
    sim.expr = 'happy';
    sim.exprUntil = 0;
    sim.blinkUntil = 0;
    sim.blinkAt = sim.time + 2 + Math.random() * 2;
    sim.nextIdleExpr = sim.time + 3.5 + Math.random() * 2.5;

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
    if (animate) setExpr('star', 1.15);
    const hint = $('slime-hint');
    if (hint) hint.textContent = `${shape.name} slime ♡ · poke, squish or drag to stretch`;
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
    pts.forEach((q) => {
        q.mx -= meanX;
        q.my -= meanY;
        const mag = Math.hypot(q.mx, q.my);
        if (mag > MOLD_MAX) {
            q.mx = (q.mx / mag) * MOLD_MAX;
            q.my = (q.my / mag) * MOLD_MAX;
        }
    });
}

function moldPose(strength) {
    const pts = sim.points;
    const R = sim.R;
    const k = strength * (reducedMotion() ? 0.6 : 1);
    pts.forEach((q) => {
        const curX = (q.x - sim.cx) / R;
        const curY = (q.y - sim.cy) / R;
        q.mx += (curX - (q.nx + q.mx)) * k;
        q.my += (curY - (q.ny + q.my)) * k;
    });
    smoothMold(2);
}

function pokeSlime(px, py) {
    const R = sim.R;
    const dist = Math.hypot(px - sim.cx, py - sim.cy);
    if (dist > R * 1.95) return false;
    const reduce = reducedMotion();
    const sigma = R * 0.5;
    const power = reduce ? 130 : 250;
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
        q.mx += (towardX / len) * 0.045 * w;
        q.my += (towardY / len) * 0.045 * w;
    }
    smoothMold(1);
    spawnBurst(px, py, 5, 0.7);
    return true;
}

function startStretch(px, py) {
    const press = sim.press || { x: px, y: py };
    let best = 0;
    let bestDist = Infinity;
    sim.points.forEach((q, i) => {
        const d = Math.hypot(q.x - press.x, q.y - press.y);
        if (d < bestDist) { bestDist = d; best = i; }
    });
    const grabbable = [];
    [[0, 1], [1, 0.62], [-1, 0.62], [2, 0.28], [-2, 0.28]].forEach(([offset, weight]) => {
        grabbable.push({ i: (best + offset + N) % N, w: weight });
    });
    sim.pressing = false;
    sim.grab = { x: px, y: py, points: grabbable };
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
    const grab = sim.grab;
    const moldDecay = Math.exp(-MOLD_DECAY * dt);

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
            if (grab) {
                for (const g of grab.points) {
                    if (g.i === i) {
                        ax += (grab.x - q.x) * 310 * g.w;
                        ay += (grab.y - q.y) * 310 * g.w;
                    }
                }
            } else if (sim.pressing && sim.press) {
                const ddx = q.x - sim.press.x;
                const ddy = q.y - sim.press.y;
                const w = Math.exp(-(ddx * ddx + ddy * ddy) / (2 * (R * 0.58) * (R * 0.58)));
                ax += (sim.press.x - q.x) * 84 * w;
                ay += (sim.press.y - q.y) * 84 * w;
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

    // slowly forget the old mold so the blob always finds its way home
    for (let i = 0; i < n; i += 1) {
        pts[i].mx *= moldDecay;
        pts[i].my *= moldDecay;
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

    // how squished is it right now? (drives the face + wobble expression)
    let def = 0;
    for (let i = 0; i < n; i += 1) {
        const q = pts[i];
        def += Math.hypot(q.x - (cx + (q.nx + q.mx) * R), q.y - (cy + (q.ny + q.my) * R));
    }
    def = def / n / R;
    const squish = clamp(def * 2.8 + (sim.pressing ? 0.32 : 0) + (grab ? 0.5 : 0), 0, 1);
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
    if (grab) {
        sim.expr = 'stretch';
    } else if (sim.pressing) {
        sim.expr = 'squish';
    } else if (sim.time < sim.exprUntil) {
        // keep the forced expression (star / surprised / cheer / wink / tongue …)
    } else if (sim.time < sim.blinkUntil) {
        sim.expr = 'blink';
    } else if (sim.time > sim.nextIdleExpr) {
        const pool = ['cheer', 'wink', 'tongue', 'cheer', 'star'];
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
    } else if (expr === 'stretch' || expr === 'cheer') {
        const s = expr === 'stretch' ? R * 0.082 : R * 0.075;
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

    // big glossy highlight
    ctx.save();
    ctx.fillStyle = pal.gloss;
    ctx.beginPath();
    ctx.ellipse(mx - R * 0.34, my - R * 0.4, R * 0.3, R * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.glossSoft;
    ctx.beginPath();
    ctx.arc(mx - R * 0.08, my - R * 0.56, R * 0.052, 0, Math.PI * 2);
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
    sim.down = false;
    sim.pressing = false;
    sim.grab = null;
    sim.press = null;
    sim.startPoint = null;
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
    }
}

function freshBlob() {
    const next = nextShapeIndex();
    applyShape(next, true, true);
    sim.hintDimmed = false;
    $('slime-hint')?.classList.remove('dim');
    spawnBurst(sim.cx, sim.cy - sim.R * 0.25, 12, 1.1);
    vibrate([6, 22, 10]);
    sfxSquelch(0.85);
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
        if (state.currentScreen !== 'slime' || sim.down) return;
        const pt = localPoint(e);
        if (e.pointerType !== 'mouse') e.preventDefault();
        updateLook(pt);
        sim.pointerId = e.pointerId;
        sim.down = true;
        sim.press = pt;
        sim.startPoint = pt;
        sim.grab = null;
        if (pokeSlime(pt.x, pt.y)) {
            sim.pressing = true;
            setExpr('surprised', 0.3);
            registerSquish();
            sfxSquelch(0.9);
            vibrate(5);
        } else {
            sim.pressing = false;
            sim.down = false;
        }
    });

    canvas.addEventListener('pointermove', (e) => {
        const pt = localPoint(e);
        if (state.currentScreen === 'slime') updateLook(pt);
        if (!sim.down || e.pointerId !== sim.pointerId) return;
        if (!sim.grab && sim.startPoint) {
            const moved = Math.hypot(pt.x - sim.startPoint.x, pt.y - sim.startPoint.y);
            if (moved > 12) startStretch(pt.x, pt.y);
        }
        if (sim.grab) {
            sim.grab.x = pt.x;
            sim.grab.y = pt.y;
        }
    });

    const release = (e) => {
        if (!sim.down) return;
        if (e && sim.pointerId !== null && e.pointerId !== sim.pointerId) return;
        const wasStretch = Boolean(sim.grab);
        sim.down = false;
        sim.pressing = false;
        sim.grab = null;
        sim.press = null;
        sim.startPoint = null;
        sim.pointerId = null;
        if (wasStretch) {
            moldPose(0.34);
            sfxSquelch(0.7);
            vibrate([4, 16, 6]);
            spawnBurst(sim.cx, sim.cy - sim.R * 0.4, 8, 0.9);
        } else {
            setExpr('surprised', 0.32);
            moldPose(0.16);
        }
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => {
        sim.lookTX = 0;
        sim.lookTY = 0;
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
