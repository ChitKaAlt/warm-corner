// little chimes ♡ — tap or drag across pastel glass tubes; they swing and ring soft notes.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxChime } from '../lib/sfx.js';

// F4 G4 A4 C5 D5 — F major pentatonic, so any combination sounds pretty.
const PITCHES = [349.23, 392.0, 440.0, 523.25, 587.33];
const TUBE_TINTS = ['blue', 'pink', 'purple', 'pink', 'blue'];

const GLASS = {
    blue: {
        light: { hi: '#EEF9FF', mid: '#A8D9F8', deep: '#6BB2EC', edge: '#4A8CCB', gloss: 'rgba(255,255,255,0.82)', glow: 'rgba(143,196,232,0.9)' },
        dark: { hi: '#C4E8FF', mid: '#4E86B2', deep: '#2C5375', edge: '#9FD0F4', gloss: 'rgba(255,255,255,0.5)', glow: 'rgba(120,170,220,0.7)' },
    },
    pink: {
        light: { hi: '#FFF2F9', mid: '#F9BFDB', deep: '#EC8DBC', edge: '#CE5F97', gloss: 'rgba(255,255,255,0.85)', glow: 'rgba(240,150,190,0.9)' },
        dark: { hi: '#FFC6E1', mid: '#A8547A', deep: '#622F49', edge: '#FFA9CE', gloss: 'rgba(255,255,255,0.5)', glow: 'rgba(230,130,175,0.7)' },
    },
    purple: {
        light: { hi: '#F6EFFF', mid: '#CFB4F5', deep: '#9E7BE2', edge: '#7451BC', gloss: 'rgba(255,255,255,0.82)', glow: 'rgba(170,135,230,0.9)' },
        dark: { hi: '#D8BDFF', mid: '#6B4DA6', deep: '#3F2C64', edge: '#C9A9F2', gloss: 'rgba(255,255,255,0.5)', glow: 'rgba(150,115,215,0.7)' },
    },
};

const SCENE = {
    light: {
        bgTop: '#F3F9FF', bgBottom: '#FDECF5', cloud: '#FFFFFF', cloudShade: '#E9D0EA',
        cloudHi: 'rgba(255,255,255,0.95)', string: 'rgba(122,100,150,0.45)',
        bow: '#F5A8CB', bowShade: '#E088B4', knot: '#FCE3EF', glow: 'rgba(216,199,242,0.55)',
    },
    dark: {
        bgTop: '#262040', bgBottom: '#1B1725', cloud: '#473C69', cloudShade: '#2A2340',
        cloudHi: 'rgba(255,255,255,0.14)', string: 'rgba(201,169,232,0.4)',
        bow: '#E39AC2', bowShade: '#B56E98', knot: '#FFE3F2', glow: 'rgba(150,110,220,0.24)',
    },
};

const sim = {
    running: false,
    width: 0,
    height: 0,
    dpr: 1,
    tubes: [],
    sparkles: [],
    spacing: 60,
    pivotY: 120,
    fixtureCx: 160,
    time: 0,
    last: 0,
    count: 0,
    total: 0,
    active: false,
    pointerId: null,
    lastPointer: null,
    clinkCool: 0,
};

let canvas = null;
let ctx = null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDark = () => document.documentElement.dataset.theme === 'dark';

function glassPalette(tint) {
    return GLASS[tint][isDark() ? 'dark' : 'light'];
}

function layoutChimes() {
    const w = sim.width;
    const h = sim.height;
    const spacing = Math.min(w * 0.168, 78);
    const width = clamp(spacing * 0.42, 15, 30);
    const pivotY = h * 0.31;
    const stringLen = Math.max(18, h * 0.055);
    const maxLen = Math.min(h * 0.43, w * 0.68);
    const minLen = maxLen * 0.74;
    const cx = w / 2;

    if (sim.tubes.length !== PITCHES.length) {
        sim.tubes = PITCHES.map((freq, i) => ({
            angle: 0, angVel: 0, cool: 0, flash: 0,
            x: 0, pivotY: 0, stringLen: 0, len: 0, width: 0,
            freq, tint: TUBE_TINTS[i],
        }));
    }
    sim.tubes.forEach((t, i) => {
        t.x = cx + (i - 2) * spacing;
        t.pivotY = pivotY;
        t.stringLen = stringLen;
        t.len = maxLen - (i / (PITCHES.length - 1)) * (maxLen - minLen);
        t.width = width;
    });
    sim.spacing = spacing;
    sim.pivotY = pivotY;
    sim.fixtureCx = cx;
}

function updateCounters() {
    const count = $('chimes-count');
    const all = $('chimes-total');
    if (count) count.textContent = String(sim.count);
    if (all) all.textContent = `✨ ${sim.total}`;
}

function updateHint() {
    const hint = $('chimes-hint');
    if (!hint) return;
    const on = getStore('soundOn', true);
    hint.textContent = on ? 'tap or drag across the tubes ♡' : 'turn the sound on for chimes ♡ · tap anyway';
    hint.classList.toggle('muted', !on);
}

function spawnSparkles(t) {
    const pal = glassPalette(t.tint);
    const reach = t.stringLen + t.len * (0.45 + Math.random() * 0.4);
    const px = t.x + Math.sin(t.angle) * reach;
    const py = t.pivotY + Math.cos(t.angle) * reach;
    const colors = [pal.hi, pal.edge, '#FFE6A6', '#FFC4DE', '#FFFFFF'];
    const n = reducedMotion() ? 2 : 5;
    for (let i = 0; i < n; i += 1) {
        sim.sparkles.push({
            x: px + (Math.random() - 0.5) * t.width * 1.4,
            y: py + (Math.random() - 0.5) * 22,
            vx: (Math.random() - 0.5) * 44,
            vy: -14 - Math.random() * 34,
            life: 0.7 + Math.random() * 0.7,
            max: 1.4,
            size: 2.4 + Math.random() * 3.2,
            rot: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 2.6,
            color: colors[Math.floor(Math.random() * colors.length)],
            kind: Math.random() < 0.3 ? 'heart' : Math.random() < 0.62 ? 'star' : 'dot',
        });
    }
}

function ringTube(i, dir, strength = 1) {
    const t = sim.tubes[i];
    if (!t) return;
    t.angVel += dir * (0.85 + 0.45 * strength);
    t.cool = 0.11;
    t.flash = 1;
    sfxChime(t.freq, { gain: 0.074 - i * 0.004, dur: 1.9 });
    sim.count += 1;
    sim.total += 1;
    setStore('chimeNotes', sim.total);
    updateCounters();
    vibrate(6);
    spawnSparkles(t);
}

function clink(i) {
    const t = sim.tubes[i];
    if (!t) return;
    t.flash = Math.max(t.flash, 0.55);
    sfxChime(t.freq * 2, { gain: 0.02, dur: 0.7 });
    vibrate(3);
}

function tubeAt(px, py) {
    let hit = -1;
    for (let i = 0; i < sim.tubes.length; i += 1) {
        const t = sim.tubes[i];
        const dx = px - t.x;
        const dy = py - t.pivotY;
        const cos = Math.cos(t.angle);
        const sin = Math.sin(t.angle);
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        const halfW = Math.max(t.width * 0.62, 13);
        if (Math.abs(lx) <= halfW && ly >= -4 && ly <= t.stringLen + t.len + 8) {
            hit = i;
            break;
        }
    }
    return hit;
}

function hitWithPointer(pt, dx) {
    const i = tubeAt(pt.x, pt.y);
    if (i < 0) return;
    const t = sim.tubes[i];
    if (t.cool > 0) return;
    const dir = Math.abs(dx) > 1.5 ? Math.sign(dx) : pt.x >= t.x ? 0.9 : -0.9;
    ringTube(i, dir, Math.min(1.6, 0.7 + Math.abs(dx) * 0.045));
}

function updateChimes(dt) {
    const reduce = reducedMotion();
    const g = 2350;
    const damping = reduce ? 1.5 : 0.58;
    const tubes = sim.tubes;

    for (let i = 0; i < tubes.length; i += 1) {
        const t = tubes[i];
        if (t.cool > 0) t.cool = Math.max(0, t.cool - dt);
        if (t.flash > 0) t.flash = Math.max(0, t.flash - dt * 2.6);
        const reach = t.stringLen + t.len * 0.58;
        let acc = -(g / reach) * Math.sin(t.angle);
        if (!reduce) acc += 0.055 * Math.sin(sim.time * 0.85 + i * 1.2);
        t.angVel += acc * dt;
        t.angVel *= Math.exp(-damping * dt);
        t.angle += t.angVel * dt;
        if (t.angle > 0.85) { t.angle = 0.85; t.angVel *= -0.35; }
        if (t.angle < -0.85) { t.angle = -0.85; t.angVel *= -0.35; }
    }

    // gentle neighbour clinks
    if (sim.clinkCool > 0) sim.clinkCool = Math.max(0, sim.clinkCool - dt);
    for (let i = 0; i < tubes.length - 1; i += 1) {
        const a = tubes[i];
        const b = tubes[i + 1];
        const ra = a.stringLen + a.len * 0.78;
        const rb = b.stringLen + b.len * 0.78;
        const xa = a.x + Math.sin(a.angle) * ra;
        const xb = b.x + Math.sin(b.angle) * rb;
        const minGap = (a.width + b.width) * 0.5;
        const sep = xb - xa;
        if (sep < minGap) {
            const overlap = Math.min(minGap - sep, minGap * 0.5);
            a.angVel -= (overlap * 20) / ra;
            b.angVel += (overlap * 20) / rb;
            a.angle -= (overlap * 0.22) / ra;
            b.angle += (overlap * 0.22) / rb;
            const rel = b.angVel * rb - a.angVel * ra;
            if (rel < -25 && sim.clinkCool <= 0) {
                sim.clinkCool = 0.18;
                clink(i + 1);
            }
        }
    }

    for (let i = sim.sparkles.length - 1; i >= 0; i -= 1) {
        const s = sim.sparkles[i];
        s.life -= dt;
        if (s.life <= 0) { sim.sparkles.splice(i, 1); continue; }
        s.vy += 22 * dt;
        s.vx *= Math.exp(-1.4 * dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.spin * dt;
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
        const rad = i % 2 === 0 ? r : r * 0.36;
        const ang = -Math.PI / 2 + (i * Math.PI) / 4;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
}

function fillCloud(c, cx, cy, halfW, r) {
    c.beginPath();
    c.ellipse(cx, cy + 2, halfW * 0.9, r * 0.95, 0, 0, Math.PI * 2);
    c.moveTo(cx - halfW * 0.62 + r * 0.85, cy - 1);
    c.arc(cx - halfW * 0.62, cy - 1, r * 0.85, 0, Math.PI * 2);
    c.moveTo(cx - halfW * 0.22 + r * 1.15, cy - r * 0.72);
    c.arc(cx - halfW * 0.22, cy - r * 0.72, r * 1.15, 0, Math.PI * 2);
    c.moveTo(cx + halfW * 0.2 + r, cy - r * 0.58);
    c.arc(cx + halfW * 0.2, cy - r * 0.58, r, 0, Math.PI * 2);
    c.moveTo(cx + halfW * 0.58 + r * 0.85, cy - 1);
    c.arc(cx + halfW * 0.58, cy - 1, r * 0.85, 0, Math.PI * 2);
    c.fill();
}

function drawFixture(scene) {
    const cx = sim.fixtureCx;
    const cy = sim.pivotY - 26;
    const halfW = Math.min(sim.width * 0.4, sim.spacing * 2 + (sim.tubes[0]?.width || 24) * 1.5);
    const r = clamp(halfW * 0.19, 13, 21);
    const topY = cy - r * 1.87;

    ctx.save();
    // shaded rim under the cloud
    ctx.fillStyle = scene.cloudShade;
    fillCloud(ctx, cx, cy + 5, halfW, r);
    // fluffy cloud body
    ctx.fillStyle = scene.cloud;
    fillCloud(ctx, cx, cy, halfW, r);
    // soft highlights on the bumps
    ctx.fillStyle = scene.cloudHi;
    ctx.beginPath();
    ctx.arc(cx - halfW * 0.26, cy - r * 1.2, r * 0.3, 0, Math.PI * 2);
    ctx.arc(cx + halfW * 0.14, cy - r * 1.02, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // bow sitting on top of the cloud
    const bowY = topY - 3;
    ctx.fillStyle = scene.bow;
    ctx.beginPath();
    ctx.ellipse(cx - 13, bowY, 12, 7.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 13, bowY, 12, 7.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = scene.bowShade;
    ctx.beginPath();
    ctx.ellipse(cx - 16, bowY + 8, 5.5, 9, 0.62, 0, Math.PI * 2);
    ctx.ellipse(cx + 16, bowY + 8, 5.5, 9, -0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = scene.knot;
    ctx.beginPath();
    ctx.arc(cx, bowY, 5.6, 0, Math.PI * 2);
    ctx.fill();
    // tiny knot shine
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(cx - 1.6, bowY - 1.8, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawChimes() {
    if (!ctx) return;
    const w = sim.width;
    const h = sim.height;
    ctx.clearRect(0, 0, w, h);
    const scene = SCENE[isDark() ? 'dark' : 'light'];

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, scene.bgTop);
    bg.addColorStop(1, scene.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const gy = sim.pivotY + Math.min(h * 0.2, 130);
    const halo = ctx.createRadialGradient(sim.fixtureCx, gy, 10, sim.fixtureCx, gy, Math.max(w, h) * 0.55);
    halo.addColorStop(0, scene.glow);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    drawFixture(scene);

    for (const t of sim.tubes) {
        const pal = glassPalette(t.tint);
        const dirX = Math.sin(t.angle);
        const dirY = Math.cos(t.angle);
        const topX = t.x + dirX * t.stringLen;
        const topY = t.pivotY + dirY * t.stringLen;

        // string
        ctx.save();
        ctx.strokeStyle = scene.string;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(t.x, t.pivotY + 2);
        ctx.lineTo(topX, topY);
        ctx.stroke();
        ctx.restore();

        // tube
        ctx.save();
        ctx.translate(topX, topY);
        ctx.rotate(-t.angle);
        const wT = t.width;
        const lT = t.len;
        if (t.flash > 0.01) {
            ctx.shadowColor = pal.glow;
            ctx.shadowBlur = 24 * t.flash;
        }
        const grad = ctx.createLinearGradient(-wT / 2, 0, wT / 2, 0);
        grad.addColorStop(0, pal.edge);
        grad.addColorStop(0.2, pal.hi);
        grad.addColorStop(0.52, pal.mid);
        grad.addColorStop(0.86, pal.deep);
        grad.addColorStop(1, pal.edge);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-wT / 2, 0, wT, lT, wT * 0.46);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;

        const sheen = ctx.createLinearGradient(0, 0, 0, lT);
        sheen.addColorStop(0, 'rgba(255,255,255,0.36)');
        sheen.addColorStop(0.25, 'rgba(255,255,255,0.06)');
        sheen.addColorStop(0.8, 'rgba(255,255,255,0)');
        sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.roundRect(-wT / 2, 0, wT, lT, wT * 0.46);
        ctx.fill();

        ctx.fillStyle = pal.gloss;
        ctx.beginPath();
        ctx.roundRect(-wT * 0.31, lT * 0.06, wT * 0.16, lT * 0.78, wT * 0.09);
        ctx.fill();

        ctx.strokeStyle = pal.edge;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-wT / 2, 0, wT, lT, wT * 0.46);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // bead where the string ties on
        ctx.fillStyle = pal.edge;
        ctx.beginPath();
        ctx.arc(0, wT * 0.32, wT * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.gloss;
        ctx.beginPath();
        ctx.arc(-wT * 0.05, wT * 0.25, wT * 0.07, 0, Math.PI * 2);
        ctx.fill();

        if (t.flash > 0.05) {
            ctx.globalAlpha = t.flash * 0.8;
            ctx.fillStyle = '#FFFFFF';
            starPath(ctx, 0, lT * 0.82, wT * 0.36 * (0.7 + 0.5 * t.flash));
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        ctx.restore();
    }

    for (const s of sim.sparkles) {
        const a = clamp(s.life / s.max, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        if (s.kind === 'heart') heartPath(ctx, 0, 0, s.size * 2.1);
        else if (s.kind === 'star') starPath(ctx, 0, 0, s.size * 1.35);
        else { ctx.beginPath(); ctx.arc(0, 0, s.size * 0.62, 0, Math.PI * 2); }
        ctx.fill();
        ctx.restore();
    }
}

function chimesLoop(ts) {
    if (!sim.running) return;
    if (!sim.last) sim.last = ts;
    const dt = clamp((ts - sim.last) / 1000, 0.001, 0.04);
    sim.last = ts;
    sim.time += dt;
    updateChimes(dt);
    drawChimes();
    state.chimesLoopId = requestAnimationFrame(chimesLoop);
}

export function resizeChimes() {
    if (!canvas || !ctx) return;
    const wrap = canvas.parentElement;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, Math.round(rect.width || 320));
    const h = Math.max(240, Math.round(rect.height || 360));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sim.width = w;
    sim.height = h;
    sim.dpr = dpr;
    layoutChimes();
}

export function startChimes() {
    stopChimes();
    sim.total = Number(getStore('chimeNotes', 0)) || 0;
    sim.count = 0;
    sim.time = 0;
    sim.last = 0;
    sim.sparkles = [];
    sim.clinkCool = 0;
    sim.tubes.forEach((t) => { t.angle = 0; t.angVel = 0; t.cool = 0; t.flash = 0; });
    resizeChimes();
    updateCounters();
    updateHint();
    sim.running = true;
    drawChimes();
    state.chimesLoopId = requestAnimationFrame(chimesLoop);
}

export function stopChimes() {
    sim.running = false;
    sim.active = false;
    sim.pointerId = null;
    sim.lastPointer = null;
    if (state.chimesLoopId) {
        cancelAnimationFrame(state.chimesLoopId);
        state.chimesLoopId = null;
    }
}

export function setupChimes() {
    canvas = $('chimes-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const localPoint = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    canvas.addEventListener('pointerdown', (e) => {
        if (state.currentScreen !== 'chimes') return;
        if (e.pointerType !== 'mouse') e.preventDefault();
        sim.active = true;
        sim.pointerId = e.pointerId;
        const pt = localPoint(e);
        sim.lastPointer = pt;
        hitWithPointer(pt, 0);
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!sim.active || state.currentScreen !== 'chimes' || e.pointerId !== sim.pointerId) return;
        if (e.pointerType === 'mouse' && e.buttons === 0) {
            sim.active = false;
            return;
        }
        const pt = localPoint(e);
        const dx = sim.lastPointer ? pt.x - sim.lastPointer.x : 0;
        sim.lastPointer = pt;
        hitWithPointer(pt, dx);
    });

    const endPointer = (e) => {
        if (e && sim.pointerId !== null && e.pointerId !== sim.pointerId) return;
        sim.active = false;
        sim.pointerId = null;
        sim.lastPointer = null;
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', endPointer);
    canvas.addEventListener('touchmove', (e) => {
        if (state.currentScreen === 'chimes') e.preventDefault();
    }, { passive: false });

    $('sound-toggle')?.addEventListener('click', () => {
        if (state.currentScreen === 'chimes') updateHint();
    });

    $('chimes-back-btn')?.addEventListener('click', () => {
        stopChimes();
        showScreen('home');
    });
}
