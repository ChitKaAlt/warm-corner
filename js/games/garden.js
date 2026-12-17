// tiny garden ♡ — plant seeds in 8 soil plots, drag a little rain cloud over them and raise
// a whole bouquet of cute flowers. Blooms are remembered (bed + flower book across visits).
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, openSheet, toast, vibrate } from '../lib/ui.js';
import { sfxTone, sfxChime, sfxSquelch } from '../lib/sfx.js';

const PLOTS = 8;
const COLS = 4;
const BLOOM_AT = 0.9;
const WATER_RATE = 0.215; // p per second of full-cloud rain (≈4.2s per flower)
const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5, 1174.66];

const FLOWERS = [
    { id: 'daisy', name: 'daisy', kind: 'daisy', h: 1.02, size: 0.42, petal: '#FFFFFF', petal2: '#E9DFF6', center: '#FFD36E', center2: '#EFA53A' },
    { id: 'cosmos', name: 'cosmos', kind: 'cosmos', h: 1.16, size: 0.4, petal: '#FFB7D5', petal2: '#FF95BE', center: '#FFE08A', center2: '#EFA53A' },
    { id: 'sunflower', name: 'sunflower', kind: 'sunflower', h: 1.26, size: 0.46, petal: '#FFD15C', petal2: '#FFB43A', center: '#9A6B4C', center2: '#6E4A34' },
    { id: 'heart', name: 'heart bloom', kind: 'heart', h: 0.98, size: 0.4, petal: '#FF9BC0', petal2: '#F577A8', center: '#FFE08A', center2: '#EFA53A' },
    { id: 'buttercup', name: 'buttercup', kind: 'buttercup', h: 0.9, size: 0.34, petal: '#FFE277', petal2: '#FFCB45', center: '#FFB347', center2: '#E8902A' },
    { id: 'clover', name: 'clover', kind: 'clover', h: 0.84, size: 0.38, petal: '#A8D8B4', petal2: '#86C39A', center: '#FFE9F1', center2: '#F5B7CE' },
    { id: 'sakura', name: 'cherry blossom', kind: 'sakura', h: 1.06, size: 0.4, petal: '#FFD0E0', petal2: '#FFAECB', center: '#FF8FB5', center2: '#E86C99' },
    { id: 'tulip', name: 'tulip', kind: 'tulip', h: 1.12, size: 0.38, petal: '#FF9E9E', petal2: '#FA7B86', center: '#FFD1D1', center2: '#E86C78' },
    { id: 'bluebell', name: 'bluebell', kind: 'bluebell', h: 1.08, size: 0.36, petal: '#A9C6FF', petal2: '#86ABF7', center: '#E8F0FF', center2: '#6F96F2' },
    { id: 'lavender', name: 'lavender', kind: 'lavender', h: 1.22, size: 0.34, petal: '#C3A6F2', petal2: '#A987E6', center: '#E3D3FF', center2: '#8E6ED0' },
    { id: 'dandelion', name: 'dandelion puff', kind: 'dandelion', h: 1.2, size: 0.42, petal: '#FFFFFF', petal2: '#EFE8FF', center: '#FFF4CC', center2: '#E3D7F4' },
    { id: 'rose', name: 'rose', kind: 'rose', h: 1.0, size: 0.42, petal: '#FF8FB2', petal2: '#F26C9A', center: '#FFB6CF', center2: '#C94E7C' },
];
const FLOWER_BY_ID = Object.fromEntries(FLOWERS.map((f) => [f.id, f]));

const sim = {
    running: false,
    loaded: false,
    width: 0,
    height: 0,
    dpr: 1,
    cx: 0,
    cy: 0,
    U: 44,
    bedTop: 0,
    plots: [],
    time: 0,
    last: 0,
    bag: [],
    lastFlower: null,
    blooms: 0,
    total: 0,
    noteIdx: 0,
    found: [],
    plantedOnce: false,
    bloomedOnce: false,
    fx: [],
    dropsBokeh: [],
    cloud: { x: 0, y: 0, alpha: 0, visible: false, bob: 0 },
    pointer: null,
    rainTimer: 0,
    saveCd: 0,
    nextBokeh: 2,
    nextFirefly: 1.5,
};

let canvas = null;
let ctx = null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDark = () => document.documentElement.dataset.theme === 'dark';
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeOutBack = (t) => {
    const x = clamp(t, 0, 1) - 1;
    return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};

function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function gardenPalette() {
    if (isDark()) {
        return {
            dark: true,
            skyTop: '#261E42', skyBottom: '#3A2B57',
            sunGlow: 'rgba(255,224,184,0.22)', sunCore: '#FFE5BF',
            cloud: '#433766', cloudHi: 'rgba(255,255,255,0.14)', cloudFace: '#F3E9FF', cloudBlush: 'rgba(255,158,196,0.55)',
            hillFar: '#302B57', hillNear: '#262344',
            soil: '#3D3049', soilDark: '#2A2034', soilTop: '#4B3B5A', soilLight: '#5A486C',
            mound: '#4C3B5C', moundDark: '#382C46', pebble: '#6B5A7D',
            fence: '#6E5F90', fenceDark: '#564878',
            stem: '#8FC7A4', leaf: '#7FB896', leaf2: '#6DA586', leafVein: 'rgba(255,255,255,0.25)',
            drop: '#BFE3FF', splash: '#E8F6FF', label: '#FFF3FF',
            bokeh: ['#FFE08A', '#FFD3EA', '#B9A3E0'], firefly: '#FFF1A8',
            shadow: 'rgba(0,0,0,0.35)', empty: 'rgba(255,220,240,0.4)',
            bookEmpty: 'rgba(255,246,253,0.7)',
        };
    }
    return {
        dark: false,
        skyTop: '#FFF2FB', skyBottom: '#E9F6FF',
        sunGlow: 'rgba(255,226,186,0.55)', sunCore: '#FFF4D8',
        cloud: '#FFFFFF', cloudHi: 'rgba(255,255,255,0.9)', cloudFace: '#7A648C', cloudBlush: 'rgba(255,150,182,0.55)',
        hillFar: '#DCEED8', hillNear: '#C8E5CD',
        soil: '#DAB9A7', soilDark: '#C09680', soilTop: '#EAD1C0', soilLight: '#F4E0D3',
        mound: '#D3AD98', moundDark: '#BC927D', pebble: '#F3E0D5',
        fence: '#FFF9FE', fenceDark: '#E6D5EE',
        stem: '#86B996', leaf: '#96CBA6', leaf2: '#7FBA92', leafVein: 'rgba(255,255,255,0.55)',
        drop: '#8FCBF5', splash: '#BFE3FF', label: '#6B5480',
        bokeh: ['#F5B3D3', '#9CCBF0', '#C9A6F0'], firefly: '#FFE08A',
        shadow: 'rgba(120,90,130,0.2)', empty: 'rgba(160,120,140,0.35)',
        bookEmpty: 'rgba(78,59,92,0.35)',
    };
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

// ── bloom artwork ──────────────────────────────────────────────────────────
// Draws just the flower head centred on (x, y) with radius ~s. Shared by the garden and flower book.
function drawBloom(c, def, x, y, s, t, wiggle, pal) {
    const S = Math.max(0.5, s);
    c.save();
    c.translate(x, y);
    c.rotate(wiggle);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const edge = Math.max(1.2, S * 0.055);
    const { petal, petal2, center, center2 } = def;

    const roundPetals = (count, dist, rx, ry, fill, stroke, phase = 0) => {
        for (let i = 0; i < count; i += 1) {
            c.save();
            c.rotate(phase + (i / count) * Math.PI * 2);
            c.fillStyle = fill;
            c.strokeStyle = stroke;
            c.lineWidth = edge;
            c.beginPath();
            c.ellipse(S * dist, 0, S * rx, S * ry, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.restore();
        }
    };
    const roundCenter = (r, withDots = false) => {
        c.fillStyle = center;
        c.strokeStyle = center2;
        c.lineWidth = edge;
        c.beginPath();
        c.arc(0, 0, S * r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        if (withDots) {
            c.fillStyle = center2;
            for (let i = 0; i < 7; i += 1) {
                const a = (i / 7) * Math.PI * 2;
                c.beginPath();
                c.arc(Math.cos(a) * S * r * 0.55, Math.sin(a) * S * r * 0.55, Math.max(0.8, S * 0.035), 0, Math.PI * 2);
                c.fill();
            }
        }
        c.fillStyle = 'rgba(255,255,255,0.65)';
        c.beginPath();
        c.arc(-S * r * 0.26, -S * r * 0.28, Math.max(0.8, S * r * 0.22), 0, Math.PI * 2);
        c.fill();
    };

    if (def.kind === 'daisy') {
        roundPetals(10, 0.55, 0.46, 0.17, petal, petal2, 0.15);
        roundCenter(0.25, false);
    } else if (def.kind === 'cosmos') {
        roundPetals(8, 0.55, 0.44, 0.27, petal, petal2, 0.3);
        roundCenter(0.21, true);
    } else if (def.kind === 'sunflower') {
        for (let pass = 0; pass < 2; pass += 1) {
            const count = 12;
            for (let i = 0; i < count; i += 1) {
                c.save();
                c.rotate((i / count) * Math.PI * 2 + (pass ? Math.PI / count : 0));
                c.fillStyle = pass ? petal2 : petal;
                c.strokeStyle = pass ? center2 : petal2;
                c.lineWidth = edge * 0.8;
                c.globalAlpha = pass ? 0.9 : 1;
                const r0 = pass ? 0.22 : 0.24;
                const r1 = pass ? 0.72 : 0.98;
                c.beginPath();
                c.moveTo(S * r0, 0);
                c.quadraticCurveTo(S * ((r0 + r1) * 0.55), -S * 0.2, S * r1, 0);
                c.quadraticCurveTo(S * ((r0 + r1) * 0.55), S * 0.2, S * r0, 0);
                c.closePath();
                c.fill();
                c.stroke();
                c.restore();
            }
        }
        c.fillStyle = center;
        c.strokeStyle = center2;
        c.lineWidth = edge;
        c.beginPath();
        c.arc(0, 0, S * 0.38, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = center2;
        for (let ring = 0; ring < 2; ring += 1) {
            const rr = S * (ring ? 0.16 : 0.27);
            const cnt = ring ? 4 : 8;
            for (let i = 0; i < cnt; i += 1) {
                const a = (i / cnt) * Math.PI * 2 + ring * 0.4;
                c.beginPath();
                c.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(0.8, S * 0.035), 0, Math.PI * 2);
                c.fill();
            }
        }
    } else if (def.kind === 'heart') {
        for (let i = 0; i < 6; i += 1) {
            c.save();
            c.rotate((i / 6) * Math.PI * 2 + Math.PI / 6);
            c.rotate(Math.PI / 2);
            heartPath(c, S * 0.62, 0, S * 0.68);
            c.fillStyle = i % 2 ? petal : petal2;
            c.fill();
            c.strokeStyle = petal2;
            c.lineWidth = edge;
            c.stroke();
            c.restore();
        }
        roundCenter(0.24, false);
    } else if (def.kind === 'buttercup') {
        roundPetals(5, 0.52, 0.44, 0.3, petal, petal2, 0.2);
        roundCenter(0.2, false);
    } else if (def.kind === 'clover') {
        for (let i = 0; i < 5; i += 1) {
            c.save();
            c.rotate((i / 5) * Math.PI * 2 + 0.2);
            c.rotate(Math.PI / 2);
            heartPath(c, S * 0.58, 0, S * 0.72);
            c.fillStyle = i % 2 ? petal : petal2;
            c.fill();
            c.strokeStyle = pal.stem;
            c.lineWidth = edge * 0.8;
            c.stroke();
            // little vein
            c.strokeStyle = 'rgba(255,255,255,0.55)';
            c.lineWidth = Math.max(1, S * 0.045);
            c.beginPath();
            c.moveTo(S * 0.3, 0);
            c.lineTo(S * 0.78, 0);
            c.stroke();
            c.restore();
        }
        // fluffy cream cluster in the middle
        for (let i = 0; i < 6; i += 1) {
            const a = (i / 6) * Math.PI * 2;
            c.fillStyle = center;
            c.strokeStyle = center2;
            c.lineWidth = edge * 0.7;
            c.beginPath();
            c.arc(Math.cos(a) * S * 0.11, Math.sin(a) * S * 0.11, S * 0.085, 0, Math.PI * 2);
            c.fill();
            c.stroke();
        }
        c.fillStyle = center2;
        c.beginPath();
        c.arc(0, 0, S * 0.06, 0, Math.PI * 2);
        c.fill();
    } else if (def.kind === 'sakura') {
        roundPetals(5, 0.54, 0.48, 0.34, petal, petal2, 0.25);
        // little notch on each petal tip
        for (let i = 0; i < 5; i += 1) {
            c.save();
            c.rotate(0.25 + (i / 5) * Math.PI * 2);
            c.fillStyle = petal2;
            c.globalAlpha = 0.85;
            c.beginPath();
            c.ellipse(S * 0.98, 0, S * 0.08, S * 0.11, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
        }
        c.fillStyle = center;
        c.strokeStyle = center2;
        c.lineWidth = edge;
        c.beginPath();
        c.arc(0, 0, S * 0.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = center2;
        for (let i = 0; i < 5; i += 1) {
            const a = 0.25 + (i / 5) * Math.PI * 2;
            c.beginPath();
            c.arc(Math.cos(a) * S * 0.32, Math.sin(a) * S * 0.32, Math.max(0.9, S * 0.045), 0, Math.PI * 2);
            c.fill();
        }
    } else if (def.kind === 'tulip') {
        // outer left + right petals
        c.fillStyle = petal2;
        c.strokeStyle = center2;
        c.lineWidth = edge;
        c.beginPath();
        c.moveTo(0, S * 0.5);
        c.bezierCurveTo(-S * 0.88, S * 0.3, -S * 0.74, -S * 0.5, -S * 0.32, -S * 0.76);
        c.bezierCurveTo(-S * 0.12, -S * 0.25, -S * 0.1, S * 0.22, 0, S * 0.5);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(0, S * 0.5);
        c.bezierCurveTo(S * 0.88, S * 0.3, S * 0.74, -S * 0.5, S * 0.32, -S * 0.76);
        c.bezierCurveTo(S * 0.12, -S * 0.25, S * 0.1, S * 0.22, 0, S * 0.5);
        c.fill();
        c.stroke();
        // middle petal
        c.fillStyle = petal;
        c.beginPath();
        c.moveTo(0, S * 0.52);
        c.bezierCurveTo(-S * 0.52, S * 0.26, -S * 0.48, -S * 0.44, 0, -S * 0.8);
        c.bezierCurveTo(S * 0.48, -S * 0.44, S * 0.52, S * 0.26, 0, S * 0.52);
        c.fill();
        c.stroke();
        c.fillStyle = center;
        c.globalAlpha = 0.75;
        c.beginPath();
        c.ellipse(0, -S * 0.12, S * 0.13, S * 0.32, 0, 0, Math.PI * 2);
        c.fill();
    } else if (def.kind === 'bluebell') {
        // three little hanging bells
        // curved stems from the top
        c.strokeStyle = pal.stem;
        c.lineWidth = Math.max(1.6, S * 0.075);
        c.beginPath();
        c.moveTo(0, -S * 0.55);
        c.quadraticCurveTo(-S * 0.36, -S * 0.5, -S * 0.55, S * 0.08);
        c.moveTo(0, -S * 0.55);
        c.quadraticCurveTo(S * 0.36, -S * 0.5, S * 0.55, S * 0.08);
        c.moveTo(0, -S * 0.55);
        c.lineTo(0, -S * 0.1);
        c.stroke();
        [[-0.55, 0.28, -0.35, petal2], [0.55, 0.28, 0.35, petal2], [0, 0.12, 0, petal]].forEach(([bx, by, rot, col]) => {
            c.save();
            c.translate(S * bx, S * by);
            c.rotate(rot);
            const w = S * 0.34;
            const h = S * 0.46;
            c.fillStyle = col;
            c.strokeStyle = center2;
            c.lineWidth = edge;
            c.beginPath();
            c.moveTo(0, -h);
            c.quadraticCurveTo(w, -h * 0.35, w, h * 0.22);
            c.quadraticCurveTo(w * 0.55, h * 0.56, 0, h * 0.28);
            c.quadraticCurveTo(-w * 0.55, h * 0.56, -w, h * 0.22);
            c.quadraticCurveTo(-w, -h * 0.35, 0, -h);
            c.closePath();
            c.fill();
            c.stroke();
            c.fillStyle = center;
            c.beginPath();
            c.arc(0, h * 0.05, Math.max(1, S * 0.055), 0, Math.PI * 2);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.55)';
            c.beginPath();
            c.ellipse(-w * 0.42, -h * 0.25, w * 0.18, h * 0.26, -0.2, 0, Math.PI * 2);
            c.fill();
            c.restore();
        });
    } else if (def.kind === 'lavender') {
        // a little purple spike
        for (let i = 0; i < 9; i += 1) {
            const f = i / 8;
            const py = S * (0.6 - f * 1.5);
            const px = Math.sin(i * 2.4) * S * 0.16 * (1 - f * 0.4);
            const rr = S * (0.2 - f * 0.09);
            c.fillStyle = i % 2 ? petal : petal2;
            c.strokeStyle = center2;
            c.lineWidth = Math.max(1, edge * 0.6);
            c.beginPath();
            c.ellipse(px, py, rr * 1.05, rr * 0.9, px > 0 ? 0.3 : -0.3, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            if (i > 5) {
                c.fillStyle = center;
                c.beginPath();
                c.arc(px * 0.6, py - rr * 0.4, Math.max(0.8, S * 0.04), 0, Math.PI * 2);
                c.fill();
            }
        }
    } else if (def.kind === 'dandelion') {
        c.save();
        c.globalAlpha = 0.95;
        c.strokeStyle = petal2;
        c.lineWidth = Math.max(1, S * 0.055);
        for (let i = 0; i < 14; i += 1) {
            const a = (i / 14) * Math.PI * 2 + 0.1 * Math.sin(t * 0.8 + i);
            const r1 = S * (0.86 + 0.08 * Math.sin(i * 1.7));
            c.beginPath();
            c.moveTo(Math.cos(a) * S * 0.2, Math.sin(a) * S * 0.2);
            c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
            c.stroke();
            c.fillStyle = petal;
            c.beginPath();
            c.arc(Math.cos(a) * r1, Math.sin(a) * r1, Math.max(1.1, S * 0.075), 0, Math.PI * 2);
            c.fill();
        }
        c.fillStyle = center;
        c.globalAlpha = 0.9;
        c.beginPath();
        c.arc(0, 0, S * 0.26, 0, Math.PI * 2);
        c.fill();
        c.restore();
    } else {
        // rose: layered swirl
        roundPetals(6, 0.5, 0.4, 0.32, petal2, center2, 0.2);
        roundPetals(5, 0.32, 0.34, 0.27, petal, petal2, 0.55);
        c.fillStyle = petal2;
        c.strokeStyle = center2;
        c.lineWidth = edge;
        c.beginPath();
        c.arc(0, 0, S * 0.34, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = center;
        c.lineWidth = Math.max(1.4, S * 0.08);
        c.beginPath();
        c.arc(0, 0, S * 0.24, Math.PI * 0.25, Math.PI * 1.75);
        c.stroke();
        c.beginPath();
        c.arc(S * 0.03, -S * 0.02, S * 0.14, Math.PI * 0.1, Math.PI * 1.35);
        c.stroke();
        c.beginPath();
        c.arc(S * 0.01, S * 0.02, S * 0.055, 0, Math.PI * 1.8);
        c.stroke();
    }
    c.restore();
}

function drawLeaf(c, x, y, len, ang, pal, side) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.fillStyle = side < 0 ? pal.leaf : pal.leaf2;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
    c.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = pal.leafVein;
    c.lineWidth = Math.max(1, len * 0.07);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(len * 0.12, 0);
    c.lineTo(len * 0.8, 0);
    c.stroke();
    c.restore();
}

function plantMetrics(plot) {
    const plant = plot.plant;
    if (!plant) return null;
    const def = FLOWER_BY_ID[plant.id] || FLOWERS[0];
    const U = sim.U;
    const grow = plant.bloomed ? 1 : clamp(plant.p / BLOOM_AT, 0, 1);
    const stemH = (plant.p < 0.1 && !plant.bloomed)
        ? 0
        : def.h * U * plot.scale * (0.1 + 0.9 * easeOutCubic(grow));
    return { def, grow, stemH };
}

function bloomAnchor(plot) {
    const m = plantMetrics(plot);
    if (!m) return { x: plot.x, y: plot.y };
    const s = m.def.size * sim.U * plot.scale;
    return { x: plot.x, y: plot.y - m.stemH - s * 0.1, s };
}

// ── state helpers ──────────────────────────────────────────────────────────

function saveBed() {
    setStore('gardenBed', sim.plots.map((p) => (p.plant ? {
        id: p.plant.id,
        p: Number(clamp(p.plant.p, 0, 1).toFixed(3)),
        b: p.plant.bloomed ? 1 : 0,
    } : null)));
}

function updateCounters() {
    const b = $('garden-blooms');
    const all = $('garden-total');
    if (b) b.textContent = String(sim.blooms);
    if (all) all.textContent = `✨ ${sim.total}`;
}

function updateFlowerBook() {
    const btn = $('garden-book');
    if (btn) btn.textContent = `flower book ♡ ${sim.found.length}/${FLOWERS.length}`;
}

function updateHint() {
    const hint = $('garden-hint');
    const fresh = $('garden-fresh');
    const full = sim.plots.length === PLOTS && sim.plots.every((p) => p.plant && p.plant.bloomed);
    if (hint) {
        if (full) hint.textContent = 'full bloom ♡ fresh patch for a new garden?';
        else if (sim.bloomedOnce) hint.textContent = 'beautiful ♡ tap a bloom or plant another';
        else if (sim.plantedOnce) hint.textContent = 'drag the little cloud over your sprouts ♡';
        else hint.textContent = 'tap the soil to plant ♡ drag to make it rain';
    }
    if (fresh) fresh.classList.toggle('is-full', full);
}

function layoutPlots() {
    const w = sim.width;
    const h = sim.height;
    if (sim.plots.length !== PLOTS) {
        sim.plots = Array.from({ length: PLOTS }, () => ({ plant: null }));
    }
    for (let i = 0; i < PLOTS; i += 1) {
        const plot = sim.plots[i];
        const back = i < COLS;
        const col = i % COLS;
        plot.col = col;
        plot.row = back ? 0 : 1;
        plot.back = back;
        plot.x = w * (0.175 + col * 0.216) + (back ? 0 : w * 0.012);
        plot.y = h * (back ? 0.79 : 0.885);
        plot.scale = back ? 0.86 : 1;
        if (plot.wiggle === undefined) plot.wiggle = 0;
    }
}

function nextFlowerId() {
    const present = new Set(sim.plots.filter((p) => p.plant).map((p) => p.plant.id));
    if (!sim.bag.length) {
        sim.bag = shuffle(FLOWERS.map((f) => f.id));
        if (sim.bag.length > 1 && sim.bag[sim.bag.length - 1] === sim.lastFlower) {
            [sim.bag[0], sim.bag[sim.bag.length - 1]] = [sim.bag[sim.bag.length - 1], sim.bag[0]];
        }
    }
    let pick = -1;
    for (let i = sim.bag.length - 1; i >= 0; i -= 1) {
        if (!present.has(sim.bag[i])) { pick = i; break; }
    }
    let id;
    if (pick >= 0) {
        id = sim.bag.splice(pick, 1)[0];
    } else {
        id = sim.bag.pop();
        if (id === sim.lastFlower && sim.bag.length) {
            const swap = sim.bag.pop();
            sim.bag.push(id);
            id = swap;
        }
    }
    sim.lastFlower = id;
    return id;
}

function pushFx(p) {
    if (sim.fx.length > 160) sim.fx.shift();
    sim.fx.push(p);
}

function spawnDirt(x, y, n = 6) {
    const pal = gardenPalette();
    const reduce = reducedMotion();
    const count = reduce ? Math.ceil(n / 2) : n;
    for (let i = 0; i < count; i += 1) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const sp = 26 + Math.random() * 46;
        pushFx({
            kind: 'dirt', x: x + (Math.random() - 0.5) * sim.U * 0.3, y: y,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 260, drag: 0.8,
            life: 0.45 + Math.random() * 0.2, max: 0.65,
            size: 1.4 + Math.random() * 1.8, color: pal.soilDark,
        });
    }
}

function spawnBloomFx(plot, def) {
    const pal = gardenPalette();
    const reduce = reducedMotion();
    const U = sim.U;
    const a = bloomAnchor(plot);
    const count = reduce ? 5 : 11;
    const colors = [def.petal, def.petal2, def.center, pal.dark ? '#FFE08A' : '#FFC4DE'];
    for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 22 + Math.random() * 52;
        const life = 0.8 + Math.random() * 0.6;
        pushFx({
            kind: i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'star' : 'petal',
            x: a.x + (Math.random() - 0.5) * a.s, y: a.y + (Math.random() - 0.5) * a.s,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 34, grav: 26, drag: 1.3,
            life, max: life, size: (i % 3 === 0 ? 2.6 + Math.random() * 2 : 2 + Math.random() * 2.4) * (U / 46),
            color: colors[Math.floor(Math.random() * colors.length)],
            rot: Math.random() * Math.PI, rotV: (Math.random() - 0.5) * 3.4,
            phase: Math.random() * Math.PI * 2, sway: 10 + Math.random() * 16,
        });
    }
}

function spawnLabel(text, x, y, strong = false) {
    const reduce = reducedMotion();
    const life = strong ? 2.0 : 1.5;
    pushFx({ kind: 'label', text, x, y, vx: (Math.random() - 0.5) * 8, vy: reduce ? -14 : -24, grav: 0, drag: 1.8, life, max: life, strong: Boolean(strong) });
}

function plantSeed(plot) {
    if (plot.plant) return false;
    const id = nextFlowerId();
    plot.plant = { id, p: 0, bloomed: false, bloomT: 0 };
    plot.wiggle = 0.6;
    spawnDirt(plot.x, plot.y + sim.U * 0.04, 7);
    sim.plantedOnce = true;
    saveBed();
    updateHint();
    sfxTone(330 + Math.random() * 60, { dur: 0.09, type: 'sine', gain: 0.045, slideTo: 250 });
    vibrate(4);
    return true;
}

function bloomPlot(plot) {
    const plant = plot.plant;
    if (!plant || plant.bloomed) return;
    const def = FLOWER_BY_ID[plant.id] || FLOWERS[0];
    plant.p = 1;
    plant.bloomed = true;
    plant.bloomT = sim.time;
    plot.wiggle = 0.5;
    sim.blooms += 1;
    sim.total += 1;
    setStore('gardenBlooms', sim.total);
    let isNew = false;
    if (!sim.found.includes(plant.id)) {
        sim.found.push(plant.id);
        setStore('gardenFlowers', sim.found);
        isNew = true;
    }
    sim.bloomedOnce = true;
    sim.noteIdx += 1;
    saveBed();
    updateCounters();
    updateFlowerBook();
    updateHint();
    spawnBloomFx(plot, def);
    sfxChime(NOTES[(sim.noteIdx - 1) % NOTES.length], { gain: 0.055, dur: 1.7 });
    vibrate([5, 18, 6]);
    // little floating name above the bloom (new species get a brighter, longer label)
    const anchor = bloomAnchor(plot);
    spawnLabel(isNew ? `new ♡ ${def.name}` : `${def.name} ♡`, anchor.x, anchor.y - anchor.s * 0.55, isNew);
}

function freshPatch() {
    sim.plots.forEach((p) => {
        p.plant = null;
        p.wiggle = 0;
    });
    sim.fx = [];
    sim.bag = [];
    sim.lastFlower = null;
    sim.blooms = 0;
    sim.noteIdx = 0;
    sim.plantedOnce = false;
    sim.bloomedOnce = false;
    sim.cloud.visible = false;
    sim.cloud.alpha = 0;
    sim.pointer = null;
    saveBed();
    updateCounters();
    updateHint();
    toast('fresh patch ♡');
    sfxSquelch(0.65);
    sfxChime(880, { gain: 0.035, dur: 1.0, when: 0.08 });
    vibrate([6, 20, 10]);
}

function plotHit(px, py) {
    const U = sim.U;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < sim.plots.length; i += 1) {
        const plot = sim.plots[i];
        let hx = plot.x;
        let hy = plot.y + U * 0.05;
        if (plot.plant) {
            const a = bloomAnchor(plot);
            hy = plot.plant.bloomed ? a.y : plot.y - sim.U * plot.scale * 0.4 * (0.3 + 0.7 * clamp(plot.plant.p / BLOOM_AT, 0, 1));
        }
        const d = Math.hypot(px - hx, (py - hy) * 0.9);
        const reach = plot.plant ? U * (plot.plant.bloomed ? 0.95 : 0.8) : U * 0.78;
        if (d <= reach && d < bestD) {
            bestD = d;
            best = i;
        }
    }
    return best;
}

function handleTap(pt) {
    const idx = plotHit(pt.x, pt.y);
    if (idx < 0) return;
    const plot = sim.plots[idx];
    const U = sim.U;
    if (!plot.plant) {
        plantSeed(plot);
        return;
    }
    if (plot.plant.bloomed) {
        const def = FLOWER_BY_ID[plot.plant.id] || FLOWERS[0];
        plot.wiggle = 1;
        const a = bloomAnchor(plot);
        for (let i = 0; i < (reducedMotion() ? 2 : 4); i += 1) {
            const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2;
            const sp = 22 + Math.random() * 26;
            const life = 0.7 + Math.random() * 0.4;
            pushFx({
                kind: i % 2 ? 'heart' : 'petal',
                x: a.x + (Math.random() - 0.5) * a.s * 0.7, y: a.y + (Math.random() - 0.5) * a.s * 0.5,
                vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 20, grav: 24, drag: 1.4,
                life, max: life, size: 2.2 + Math.random() * 2,
                color: i % 2 ? '#FFB7D5' : def.petal2,
                rot: Math.random() * Math.PI, rotV: (Math.random() - 0.5) * 2.4,
                phase: Math.random() * Math.PI * 2, sway: 8 + Math.random() * 10,
            });
        }
        sfxTone(920 + (idx % 4) * 70, { dur: 0.16, type: 'sine', gain: 0.032, slideTo: 1180 });
        vibrate(4);
    } else {
        // little nudge in the right direction: a tiny sparkle
        plot.wiggle = 0.5;
        spawnDirt(plot.x, plot.y, 2);
        sfxTone(600, { dur: 0.06, type: 'sine', gain: 0.022, slideTo: 520 });
    }
}

// ── flower book sheet ──────────────────────────────────────────────────────

function openFlowerBook() {
    const pal = gardenPalette();
    const wrap = el('div', 'flower-book');
    wrap.appendChild(el('p', 'flower-book-sub', 'raise every flower to fill your little garden book ♡'));
    const grid = el('div', 'flower-book-grid');
    FLOWERS.forEach((def) => {
        const found = sim.found.includes(def.id);
        const item = el('div', `flower-book-item${found ? ' is-found' : ''}`);
        const cv = document.createElement('canvas');
        cv.width = 96;
        cv.height = 96;
        cv.className = 'flower-book-icon';
        const c = cv.getContext('2d');
        drawBloom(c, def, 48, 50, 29, 0.6, 0, pal);
        item.appendChild(cv);
        item.appendChild(el('span', 'flower-book-name', found ? def.name : '?'));
        grid.appendChild(item);
    });
    wrap.appendChild(grid);
    wrap.appendChild(el('p', 'flower-book-count', `${sim.found.length} of ${FLOWERS.length} blooms found`));
    openSheet({ title: 'flower book ♡', node: wrap, className: 'flower-book-sheet' });
}

// ── update ─────────────────────────────────────────────────────────────────

function updateGarden(dt) {
    const pal = gardenPalette();
    const reduce = reducedMotion();
    const U = sim.U;
    const p = sim.pointer;
    const watering = Boolean(p && p.down && p.watering);

    // plot wiggle decay
    for (const plot of sim.plots) {
        if (plot.wiggle > 0) plot.wiggle = Math.max(0, plot.wiggle - dt * 3.2);
    }

    // little rain cloud follows the finger while dragging
    if (watering) {
        const tx = clamp(p.x, U * 0.95, sim.width - U * 0.95);
        const ty = clamp(p.y - U * 1.15, U * 0.95, sim.height * 0.6);
        if (!sim.cloud.visible) {
            sim.cloud.x = tx;
            sim.cloud.y = ty;
            sim.cloud.visible = true;
        }
        const ease = Math.min(1, dt * 12);
        sim.cloud.x += (tx - sim.cloud.x) * ease;
        sim.cloud.y += (ty - sim.cloud.y) * ease;
        sim.cloud.alpha = Math.min(1, sim.cloud.alpha + dt * 7);

        let wateredAny = false;
        for (const plot of sim.plots) {
            const plant = plot.plant;
            if (!plant || plant.bloomed) continue;
            const wgt = clamp(1.18 - Math.abs(plot.x - sim.cloud.x) / (U * 1.15), 0, 1);
            if (wgt <= 0.03) continue;
            plant.p = Math.min(BLOOM_AT, plant.p + dt * WATER_RATE * (0.35 + 0.65 * wgt));
            wateredAny = true;
            if (plant.p >= BLOOM_AT) bloomPlot(plot);
        }
        if (wateredAny) {
            sim.saveCd -= dt;
            if (sim.saveCd <= 0) { sim.saveCd = 0.9; saveBed(); }
        }
        sim.rainTimer -= dt;
        if (sim.rainTimer <= 0) {
            sim.rainTimer = 0.05;
            const n = reduce ? 1 : 2;
            for (let i = 0; i < n; i += 1) {
                pushFx({
                    kind: 'rain',
                    x: sim.cloud.x + (Math.random() - 0.5) * U * 1.25,
                    y: sim.cloud.y + U * 0.18,
                    vx: (Math.random() - 0.5) * 16,
                    vy: 165 + Math.random() * 85,
                    life: 1.5,
                });
            }
            if (Math.random() < 0.4) sfxTone(1080 + Math.random() * 540, { dur: 0.045, type: 'sine', gain: 0.011 });
        }
    } else {
        sim.cloud.alpha = Math.max(0, sim.cloud.alpha - dt * 5);
        if (sim.cloud.alpha <= 0) sim.cloud.visible = false;
    }

    // gentle low-poly? no — twinkling bokeh drift + fireflies handled in draw with time

    // fx particles
    for (let i = sim.fx.length - 1; i >= 0; i -= 1) {
        const q = sim.fx[i];
        q.life -= dt;
        if (q.life <= 0) { sim.fx.splice(i, 1); continue; }
        if (q.kind === 'rain') {
            q.vy += 60 * dt;
            q.x += q.vx * dt;
            q.y += q.vy * dt;
            let splashed = false;
            for (const plot of sim.plots) {
                if (Math.abs(q.x - plot.x) < U * 0.5 && q.y >= plot.y + U * 0.02) {
                    splashed = true;
                    const drops = reduce ? 1 : 2;
                    for (let k = 0; k < drops; k += 1) {
                        pushFx({
                            kind: 'splash', x: q.x + (Math.random() - 0.5) * U * 0.16, y: plot.y + U * 0.02,
                            vx: (Math.random() - 0.5) * 44, vy: -22 - Math.random() * 26, grav: 190, drag: 0.4,
                            life: 0.26, max: 0.26, size: 1.4 + Math.random() * 1.2, color: pal.splash,
                        });
                    }
                    break;
                }
            }
            if (splashed || q.y > sim.height * 0.97) sim.fx.splice(i, 1);
            continue;
        }
        q.vy = (q.vy || 0) + (q.grav || 0) * dt;
        if (q.drag) {
            const f = Math.exp(-q.drag * dt);
            q.vx *= f;
            if (q.kind === 'label') q.vy *= f;
        }
        q.x += (q.vx || 0) * dt + (q.kind === 'petal' || q.kind === 'heart' || q.kind === 'star' ? Math.sin(sim.time * 1.5 + (q.phase || 0)) * (q.sway || 0) * dt * 0.5 : 0);
        q.y += q.vy * dt;
        q.rot = (q.rot || 0) + (q.rotV || 0) * dt;
    }

    // ambient twinkles (reduced motion: fewer)
    if (sim.time > sim.nextBokeh) {
        sim.nextBokeh = sim.time + (reduce ? 2.4 : 0.9) + Math.random() * 1.2;
        sim.dropsBokeh.push({
            x: Math.random() * sim.width,
            y: Math.random() * sim.height * 0.75,
            r: 1 + Math.random() * 1.8,
            life: 1.1 + Math.random() * 0.7,
            max: 1.8,
            color: pal.bokeh[Math.floor(Math.random() * pal.bokeh.length)],
        });
        if (sim.dropsBokeh.length > 16) sim.dropsBokeh.shift();
    }
    for (let i = sim.dropsBokeh.length - 1; i >= 0; i -= 1) {
        sim.dropsBokeh[i].life -= dt;
        if (sim.dropsBokeh[i].life <= 0) sim.dropsBokeh.splice(i, 1);
    }
}

// ── drawing ────────────────────────────────────────────────────────────────

function drawSkyCloud(x, y, s, color, hi) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;
    const base = s * 0.62;
    ctx.beginPath();
    ctx.ellipse(x, y + base * 0.28, s * 1.3, base * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-0.62, 0.04, 0.62], [-0.12, -0.3, 0.78], [0.46, -0.05, 0.64], [0.86, 0.2, 0.42]].forEach(([dx, dy, rr]) => {
        ctx.beginPath();
        ctx.arc(x + dx * s, y + dy * s, rr * s * 0.62, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.ellipse(x - s * 0.28, y - s * 0.3, s * 0.34, s * 0.13, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawBackdrop(pal, t, reduce) {
    const w = sim.width;
    const h = sim.height;
    const U = sim.U;
    const bedTop = sim.bedTop;

    // sun (or moon in dark mode)
    const sx = w * 0.8;
    const sy = h * 0.13;
    ctx.save();
    const sunG = ctx.createRadialGradient(sx, sy, 0, sx, sy, U * 2.6);
    sunG.addColorStop(0, pal.sunGlow);
    sunG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(sx - U * 2.7, sy - U * 2.7, U * 5.4, U * 5.4);
    ctx.fillStyle = pal.sunCore;
    ctx.globalAlpha = pal.dark ? 0.9 : 0.95;
    ctx.beginPath();
    ctx.arc(sx, sy, U * (pal.dark ? 0.36 : 0.44), 0, Math.PI * 2);
    ctx.fill();
    if (pal.dark) {
        ctx.fillStyle = 'rgba(190,160,140,0.28)';
        [[-0.1, -0.08, 0.08], [0.12, 0.06, 0.055], [-0.04, 0.14, 0.04]].forEach(([dx, dy, rr]) => {
            ctx.beginPath();
            ctx.arc(sx + U * dx, sy + U * dy, U * rr, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    ctx.restore();

    // twinkling dust / fireflies
    ctx.save();
    for (const b of sim.dropsBokeh) {
        const k = clamp(b.life / b.max, 0, 1);
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.85;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    const starCount = 14;
    ctx.save();
    for (let i = 0; i < starCount; i += 1) {
        const fx = (i * 0.618033 + 0.13) % 1;
        const fy = (i * 0.37 + 0.05) % 0.55;
        const tw = 0.4 + 0.6 * Math.sin(t * (0.7 + (i % 5) * 0.17) + i * 1.3);
        ctx.globalAlpha = (pal.dark ? 0.55 : 0.35) * (0.35 + 0.65 * tw);
        ctx.fillStyle = pal.dark ? (i % 3 === 0 ? '#FFE08A' : '#F3ECFF') : '#FFFFFF';
        const px = fx * w;
        const py = fy * h;
        ctx.beginPath();
        ctx.arc(px, py, 1 + (i % 3) * 0.55, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // slow clouds
    const cloudDrift = reduce ? 0 : t * 7;
    drawSkyCloud(((w * 0.2 + cloudDrift) % (w + U * 4)) - U * 2, h * 0.17, U * 0.62, pal.cloud, pal.cloudHi);
    drawSkyCloud(((w * 0.72 + cloudDrift * 0.6) % (w + U * 4)) - U * 2, h * 0.26, U * 0.46, pal.cloud, pal.cloudHi);

    // rolling hills
    ctx.save();
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, bedTop + 4);
    ctx.quadraticCurveTo(w * 0.22, bedTop - h * 0.11, w * 0.52, bedTop - h * 0.03);
    ctx.quadraticCurveTo(w * 0.82, bedTop - h * 0.11, w, bedTop - h * 0.035);
    ctx.lineTo(w, bedTop + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, bedTop + 4);
    ctx.quadraticCurveTo(w * 0.3, bedTop - h * 0.055, w * 0.62, bedTop - h * 0.006);
    ctx.quadraticCurveTo(w * 0.86, bedTop - h * 0.04, w, bedTop - h * 0.012);
    ctx.lineTo(w, bedTop + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // tiny picket fence along the top of the bed
    ctx.save();
    const fenceY = bedTop - U * 0.12;
    ctx.strokeStyle = pal.fenceDark;
    ctx.lineWidth = Math.max(2, U * 0.055);
    ctx.lineCap = 'round';
    [0.18, 0.34].forEach((f) => {
        ctx.beginPath();
        ctx.moveTo(0, fenceY + U * f);
        ctx.lineTo(w, fenceY + U * f);
        ctx.stroke();
    });
    ctx.fillStyle = pal.fence;
    const pickets = 12;
    for (let i = 0; i < pickets; i += 1) {
        const px = (i + 0.5) * (w / pickets);
        const ph = U * 0.42;
        ctx.beginPath();
        ctx.moveTo(px - U * 0.075, fenceY + U * 0.32);
        ctx.lineTo(px - U * 0.075, fenceY - ph * 0.1);
        ctx.quadraticCurveTo(px, fenceY - ph * 0.5, px + U * 0.075, fenceY - ph * 0.1);
        ctx.lineTo(px + U * 0.075, fenceY + U * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.fenceDark;
        ctx.lineWidth = Math.max(1.2, U * 0.022);
        ctx.stroke();
    }
    ctx.restore();

    // soil bed
    ctx.save();
    const soilG = ctx.createLinearGradient(0, bedTop, 0, h);
    soilG.addColorStop(0, pal.soil);
    soilG.addColorStop(1, pal.soilDark);
    ctx.fillStyle = soilG;
    ctx.beginPath();
    ctx.moveTo(0, bedTop + U * 0.12);
    ctx.quadraticCurveTo(w * 0.25, bedTop - U * 0.06, w * 0.5, bedTop + U * 0.06);
    ctx.quadraticCurveTo(w * 0.78, bedTop + U * 0.16, w, bedTop + U * 0.02);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // soft light rim along the top of the soil
    ctx.strokeStyle = pal.soilLight;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(2, U * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, bedTop + U * 0.12);
    ctx.quadraticCurveTo(w * 0.25, bedTop - U * 0.06, w * 0.5, bedTop + U * 0.06);
    ctx.quadraticCurveTo(w * 0.78, bedTop + U * 0.16, w, bedTop + U * 0.02);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // pebbles
    for (let i = 0; i < 12; i += 1) {
        const fx = (i * 0.618033 + 0.07) % 1;
        const fy = (i * 0.37 + 0.08) % 0.9;
        const px = fx * w;
        const py = bedTop + U * 0.3 + fy * (h - bedTop - U * 0.4);
        ctx.fillStyle = pal.pebble;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(px, py, U * (0.06 + (i % 3) * 0.02), U * 0.035, i * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawPlant(plot, pal, t, reduce) {
    const { x, y, scale } = plot;
    const U = sim.U;
    // soil mound
    ctx.save();
    ctx.fillStyle = pal.mound;
    ctx.beginPath();
    ctx.ellipse(x, y + U * 0.1 * scale, U * 0.5 * scale, U * 0.17 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.moundDark;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(x, y + U * 0.155 * scale, U * 0.36 * scale, U * 0.09 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const plant = plot.plant;
    if (!plant) {
        // soft "plant here" heart on empty soil
        const a = 0.24 + 0.12 * Math.sin(t * 2 + plot.col * 0.9 + plot.row * 1.4);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pal.label;
        heartPath(ctx, x, y + U * 0.01, U * 0.2 * scale);
        ctx.fill();
        ctx.restore();
        return;
    }
    const m = plantMetrics(plot);
    const def = m.def;
    const wig = plot.wiggle > 0 ? Math.sin(plot.wiggle * 28) * 0.12 * plot.wiggle : 0;
    const sway = reduce ? 0 : Math.sin(t * 1.2 + x * 0.035 + plot.col * 0.8) * 0.045 + wig;
    const stemH = m.stemH;

    if (stemH < 0.5 && !plant.bloomed) {
        // seed nub
        ctx.save();
        ctx.fillStyle = '#B98765';
        ctx.beginPath();
        ctx.ellipse(x, y + U * 0.02, U * 0.07 * scale, U * 0.05 * scale, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(x - U * 0.02, y + U * 0.005, U * 0.022 * scale, U * 0.013 * scale, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
    }

    const baseY = y + U * 0.02;
    const topX = x + Math.sin(sway) * stemH * 0.55;
    const topY = baseY - stemH;
    const ctrlX = x + Math.sin(sway * 0.6) * stemH * 0.2;
    const ctrlY = baseY - stemH * 0.55;

    // stem
    ctx.save();
    ctx.strokeStyle = pal.stem;
    ctx.lineWidth = Math.max(2, U * 0.075 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, topX, topY);
    ctx.stroke();
    ctx.restore();

    const stemPoint = (f) => {
        const u = 1 - f;
        return {
            x: u * u * x + 2 * u * f * ctrlX + f * f * topX,
            y: u * u * baseY + 2 * u * f * ctrlY + f * f * topY,
        };
    };

    // leaves (a first pair early, a second pair as it gets taller)
    const leafLen = U * 0.34 * scale;
    if (m.grow > 0.08) {
        const lp = stemPoint(0.3);
        const ll = leafLen * (0.55 + 0.45 * Math.min(1, m.grow * 1.4));
        const fl = reduce ? 0 : Math.sin(t * 1.7 + plot.col + plot.row * 2) * 0.05;
        drawLeaf(ctx, lp.x, lp.y, ll, Math.PI - 0.5 + sway * 1.3 + fl, pal, -1);
        drawLeaf(ctx, lp.x, lp.y, ll, 0.5 + sway * 1.3 + fl, pal, 1);
    }
    if (m.grow > 0.4) {
        const lp2 = stemPoint(0.55);
        const ll2 = leafLen * 0.76;
        drawLeaf(ctx, lp2.x, lp2.y, ll2, Math.PI - 0.64 + sway * 1.4, pal, -1);
        drawLeaf(ctx, lp2.x, lp2.y, ll2, 0.64 + sway * 1.4, pal, 1);
    }

    if (!plant.bloomed) {
        // closed bud when nearly grown
        if (plant.p > 0.56) {
            const budR = U * (0.12 + 0.075 * clamp((plant.p - 0.56) / 0.34, 0, 1)) * scale;
            const bx = topX + Math.sin(sway) * U * 0.04;
            const by = topY - budR * 0.55;
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(sway * 0.8);
            ctx.fillStyle = pal.leaf;
            ctx.beginPath();
            ctx.ellipse(-budR * 0.56, budR * 0.62, budR * 0.62, budR * 0.28, -0.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(budR * 0.56, budR * 0.62, budR * 0.62, budR * 0.28, 0.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = def.petal;
            ctx.strokeStyle = def.petal2;
            ctx.lineWidth = Math.max(1.4, budR * 0.14);
            ctx.beginPath();
            ctx.ellipse(0, -budR * 0.15, budR * 0.72, budR * 1.05, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.beginPath();
            ctx.ellipse(-budR * 0.24, -budR * 0.5, budR * 0.16, budR * 0.3, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        return;
    }

    // full bloom, popping open with a happy little overshoot
    const openK = easeOutBack(clamp((sim.time - plant.bloomT) / 0.5, 0, 1));
    if (openK > 0.01) {
        const s = def.size * U * scale * openK;
        const cx0 = topX + Math.sin(sway) * U * 0.07;
        const cy0 = topY - def.size * U * scale * 0.2;
        drawBloom(ctx, def, cx0, cy0, s, t, sway * 1.5, pal);
    }
}

function drawButterflies(pal, t, reduce) {
    const blooms = sim.plots.filter((p) => p.plant && p.plant.bloomed);
    if (!blooms.length) return;
    const U = sim.U;
    const n = Math.min(3, blooms.length);
    const colors = pal.dark ? ['#FFB7D5', '#A9C6FF', '#FFE08A'] : ['#FF9EC4', '#8FBDF0', '#FFD36E'];
    for (let k = 0; k < n; k += 1) {
        const A = blooms[k % blooms.length];
        const B = blooms[(k + 1) % blooms.length];
        const orbit = (plot, ph) => {
            const def = FLOWER_BY_ID[plot.plant.id] || FLOWERS[0];
            return {
                x: plot.x + Math.cos(t * 0.85 + ph) * U * 1.05 * (reduce ? 0.5 : 1),
                y: plot.y - def.h * U * plot.scale * 0.86 - U * 0.12 + Math.sin(t * 1.3 + ph * 1.7) * U * 0.42 * (reduce ? 0.45 : 1),
            };
        };
        const mix = blooms.length > 1 && !reduce ? 0.5 - 0.5 * Math.cos(t * 0.32 + k * 2.2) : 0;
        const pa = orbit(A, k * 1.9 + 0.4);
        const pb = orbit(B, k * 1.9 + 2.3);
        const x = pa.x + (pb.x - pa.x) * mix;
        const y = pa.y + (pb.y - pa.y) * mix - Math.sin(mix * Math.PI) * U * 0.55;
        const flap = reduce ? 0.62 : 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + k * 2));
        const heading = Math.atan2((pb.y - pa.y) * Math.sin(mix * Math.PI), (pb.x - pa.x) * Math.sin(mix * Math.PI) + 0.001);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(reduce ? 0 : clamp(heading, -0.6, 0.6) * 0.5 + Math.sin(t * 1.1 + k) * 0.15);
        ctx.globalAlpha = 0.94;
        [-1, 1].forEach((side) => {
            ctx.save();
            ctx.scale(side * flap, 1);
            ctx.fillStyle = colors[k % colors.length];
            ctx.beginPath();
            ctx.ellipse(U * 0.22, -U * 0.05, U * 0.21, U * 0.135, -0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.62;
            ctx.beginPath();
            ctx.ellipse(U * 0.16, U * 0.12, U * 0.135, U * 0.09, 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = pal.dark ? '#3A3050' : '#6B5480';
        ctx.lineWidth = Math.max(1.4, U * 0.04);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -U * 0.1);
        ctx.lineTo(0, U * 0.18);
        ctx.stroke();
        ctx.restore();
    }
}

function drawRainCloud(pal, t, reduce) {
    const c = sim.cloud;
    if (!c.visible && c.alpha <= 0.01) return;
    const U = sim.U;
    const s = U * 0.86;
    const alpha = clamp(c.alpha, 0, 1);
    const bob = reduce ? 0 : Math.sin(t * 3.1) * U * 0.04;
    const x = c.x;
    const y = c.y + bob;
    ctx.save();
    ctx.globalAlpha = alpha;
    // shadow under cloud
    ctx.fillStyle = pal.shadow;
    ctx.globalAlpha = alpha * 0.35;
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.72, s * 0.95, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.18, s * 1.18, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-0.62, 0.02, 0.56], [-0.14, -0.28, 0.72], [0.42, -0.02, 0.58], [0.82, 0.16, 0.4]].forEach(([dx, dy, rr]) => {
        ctx.beginPath();
        ctx.arc(x + dx * s, y + dy * s, rr * s * 0.62, 0, Math.PI * 2);
        ctx.fill();
    });
    // highlight
    ctx.globalAlpha = alpha * 0.75;
    ctx.fillStyle = pal.cloudHi;
    ctx.beginPath();
    ctx.ellipse(x - s * 0.28, y - s * 0.3, s * 0.32, s * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // tiny happy face
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = pal.cloudFace;
    ctx.fillStyle = pal.cloudFace;
    ctx.lineWidth = Math.max(1.8, s * 0.065);
    ctx.lineCap = 'round';
    const ey = y + s * 0.02;
    [-1, 1].forEach((side) => {
        const ex = x + side * s * 0.24;
        ctx.beginPath();
        ctx.arc(ex, ey + s * 0.05, s * 0.085, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(x, ey + s * 0.09, s * 0.07, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = pal.cloudBlush;
    [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.ellipse(x + side * s * 0.42, ey + s * 0.12, s * 0.09, s * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
}

function drawFx(pal, t, labelsOnly) {
    const U = sim.U;
    ctx.save();
    for (const q of sim.fx) {
        const k = clamp(q.life / (q.max || 1), 0, 1);
        if (q.kind === 'label') {
            if (!labelsOnly) continue;
            ctx.globalAlpha = Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 6);
            ctx.fillStyle = pal.label;
            ctx.font = `${q.strong ? 700 : 600} ${Math.max(11, Math.round(U * (q.strong ? 0.36 : 0.3)))}px 'Quicksand', sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(q.text, q.x, q.y);
            continue;
        }
        if (labelsOnly) continue;
        if (q.kind === 'rain') {
            ctx.globalAlpha = 0.82;
            ctx.strokeStyle = pal.drop;
            ctx.lineWidth = Math.max(1.8, U * 0.045);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(q.x, q.y);
            ctx.lineTo(q.x - q.vx * 0.022, q.y - Math.min(U * 0.34, q.vy * 0.024));
            ctx.stroke();
        } else if (q.kind === 'splash') {
            ctx.globalAlpha = k * 0.9;
            ctx.fillStyle = q.color || pal.splash;
            ctx.beginPath();
            ctx.arc(q.x, q.y, Math.max(0.8, q.size || 1.4), 0, Math.PI * 2);
            ctx.fill();
        } else if (q.kind === 'dirt') {
            ctx.globalAlpha = k;
            ctx.fillStyle = q.color;
            ctx.beginPath();
            ctx.arc(q.x, q.y, Math.max(0.8, q.size || 1.6), 0, Math.PI * 2);
            ctx.fill();
        } else {
            const born = 1 - k;
            const a = Math.min(1, born * 7) * Math.min(1, k * 2.2);
            const sz = (q.size || 3) * (0.55 + 0.45 * Math.min(1, born * 4));
            ctx.save();
            ctx.globalAlpha = a * 0.95;
            ctx.translate(q.x, q.y);
            ctx.rotate(q.rot || 0);
            ctx.fillStyle = q.color;
            if (q.kind === 'heart') {
                heartPath(ctx, 0, 0, sz * 2);
                ctx.fill();
            } else if (q.kind === 'star') {
                starPath(ctx, 0, 0, sz * 1.2);
                ctx.fill();
            } else if (q.kind === 'petal') {
                ctx.beginPath();
                ctx.ellipse(0, 0, sz * 0.95, sz * 0.52, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, sz * 0.65, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }
    ctx.restore();
}

function drawGarden() {
    if (!ctx) return;
    const w = sim.width;
    const h = sim.height;
    const pal = gardenPalette();
    const t = sim.time;
    const reduce = reducedMotion();
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, pal.skyTop);
    bg.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawBackdrop(pal, t, reduce);

    // back row first, then front row, so the garden has a little depth
    for (let row = 0; row < 2; row += 1) {
        for (const plot of sim.plots) {
            if ((plot.back ? 0 : 1) === row) drawPlant(plot, pal, t, reduce);
        }
    }

    drawButterflies(pal, t, reduce);
    drawFx(pal, t, false);
    drawRainCloud(pal, t, reduce);
    drawFx(pal, t, true);
}

function gardenLoop(ts) {
    if (!sim.running) return;
    if (!sim.last) sim.last = ts;
    const dt = clamp((ts - sim.last) / 1000, 0.001, 0.04);
    sim.last = ts;
    sim.time += dt;
    updateGarden(dt);
    drawGarden();
    state.gardenLoopId = requestAnimationFrame(gardenLoop);
}

export function resizeGarden() {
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
    sim.width = w;
    sim.height = h;
    sim.dpr = dpr;
    sim.cx = w / 2;
    sim.cy = h / 2;
    sim.U = clamp(Math.min(w * 0.21, h * 0.1), 28, 56);
    sim.bedTop = h * 0.735;
    if (!sim.cloud.visible) {
        sim.cloud.x = w / 2;
        sim.cloud.y = h * 0.3;
    }
    layoutPlots();
}

function parseSavedPlant(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const def = FLOWER_BY_ID[raw.id];
    if (!def) return null;
    const p = clamp(Number(raw.p) || 0, 0, 1);
    const bloomed = Boolean(raw.b) || p >= BLOOM_AT;
    return {
        id: def.id,
        p: bloomed ? 1 : Math.min(p, BLOOM_AT - 0.001),
        bloomed,
        bloomT: bloomed ? -10 : 0,
    };
}

export function startGarden() {
    stopGarden();
    sim.total = Number(getStore('gardenBlooms', 0)) || 0;
    const savedFound = getStore('gardenFlowers', []);
    sim.found = Array.isArray(savedFound) ? savedFound.filter((id) => FLOWER_BY_ID[id]) : [];
    const savedBed = getStore('gardenBed', null);
    sim.plots = Array.from({ length: PLOTS }, (_, i) => ({
        plant: Array.isArray(savedBed) ? parseSavedPlant(savedBed[i]) : null,
        wiggle: 0,
    }));
    sim.time = 0;
    sim.last = 0;
    sim.blooms = 0;
    sim.noteIdx = 0;
    sim.bag = [];
    sim.lastFlower = null;
    sim.fx = [];
    sim.dropsBokeh = [];
    sim.pointer = null;
    sim.rainTimer = 0;
    sim.saveCd = 0;
    sim.nextBokeh = 0.6;
    sim.cloud = { x: 0, y: 0, alpha: 0, visible: false, bob: 0 };
    sim.plantedOnce = sim.plots.some((p) => p.plant);
    sim.bloomedOnce = sim.plots.some((p) => p.plant && p.plant.bloomed);
    resizeGarden();
    updateCounters();
    updateFlowerBook();
    updateHint();
    sim.loaded = true;
    sim.running = true;
    drawGarden();
    state.gardenLoopId = requestAnimationFrame(gardenLoop);
}

export function stopGarden() {
    sim.running = false;
    sim.pointer = null;
    sim.cloud.visible = false;
    if (sim.loaded && sim.plots.length === PLOTS) saveBed();
    sim.loaded = false;
    if (state.gardenLoopId) {
        cancelAnimationFrame(state.gardenLoopId);
        state.gardenLoopId = null;
    }
}

export function setupGarden() {
    canvas = $('garden-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const localPoint = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    canvas.addEventListener('pointerdown', (e) => {
        if (state.currentScreen !== 'garden') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.pointerType !== 'mouse') e.preventDefault();
        if (sim.pointer && sim.pointer.down) return;
        const pt = localPoint(e);
        sim.pointer = {
            id: e.pointerId,
            x: pt.x,
            y: pt.y,
            startX: pt.x,
            startY: pt.y,
            down: true,
            downT: sim.time,
            moved: 0,
            watering: false,
        };
        try { canvas.setPointerCapture(e.pointerId); } catch { /* not fatal */ }
    });

    canvas.addEventListener('pointermove', (e) => {
        const p = sim.pointer;
        if (!p || !p.down || e.pointerId !== p.id) return;
        const pt = localPoint(e);
        const dist = Math.hypot(pt.x - p.x, pt.y - p.y);
        p.x = pt.x;
        p.y = pt.y;
        p.moved += dist;
        if (!p.watering && Math.hypot(pt.x - p.startX, pt.y - p.startY) > 9) p.watering = true;
    });

    const release = (e) => {
        const p = sim.pointer;
        if (!p || (e && e.pointerId !== p.id)) return;
        p.down = false;
        try {
            if (canvas.hasPointerCapture?.(p.id)) canvas.releasePointerCapture(p.id);
        } catch { /* ignore */ }
        const wasTap = !p.watering && p.moved < 10 && (sim.time - p.downT) < 0.7;
        if (wasTap && e && e.type !== 'pointercancel' && state.currentScreen === 'garden') {
            handleTap({ x: p.x, y: p.y });
        }
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('touchmove', (e) => {
        if (state.currentScreen === 'garden') e.preventDefault();
    }, { passive: false });
    window.addEventListener('blur', () => {
        if (sim.pointer) {
            sim.pointer.down = false;
            sim.pointer.watering = false;
        }
    });

    $('garden-fresh')?.addEventListener('click', () => {
        if (state.currentScreen !== 'garden') return;
        freshPatch();
    });

    $('garden-book')?.addEventListener('click', () => {
        if (state.currentScreen !== 'garden') return;
        openFlowerBook();
    });

    $('garden-back-btn')?.addEventListener('click', () => {
        stopGarden();
        showScreen('home');
    });
}
