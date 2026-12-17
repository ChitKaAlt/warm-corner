// kitty cuddles ♡ — pet a round pastel cat loaf on a cushion, hear her purr, boop her nose.
// Drag across her to pet (purr + happy eyes + kneading paws + hearts). Every bit of stroking
// counts a cuddle. Boop the nose for a surprised mew. Left alone she curls up for a nap.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxMew, sfxChime, sfxTone, setPurr, stopPurr } from '../lib/sfx.js';

const COATS = ['cream', 'mochi', 'peach', 'lilac', 'tuxedo'];
const NAP_AFTER = 20;

const COAT_PAL = {
    cream: {
        light: { hi: '#FFF8EE', base: '#F6E2C6', deep: '#E1C19B', outline: '#C9A67F', patch: '#E8CFA9', paw: '#FFFBF4', earInner: '#FFC3D1', muzzle: null },
        dark: { hi: '#F6E7D2', base: '#B8946F', deep: '#6E5440', outline: '#F0DCC4', patch: '#8D6E54', paw: '#F8EDDC', earInner: '#E79AB6', muzzle: null },
    },
    mochi: {
        light: { hi: '#FCFAFF', base: '#D9D4E8', deep: '#B7B0D0', outline: '#9C93BC', patch: '#C3BCD9', paw: '#FFFFFF', earInner: '#FFC3D8', muzzle: null },
        dark: { hi: '#EFEAFF', base: '#7E7699', deep: '#4C4664', outline: '#D9D0F2', patch: '#625A7C', paw: '#F4EFFF', earInner: '#E79AB6', muzzle: null },
    },
    peach: {
        light: { hi: '#FFF4ED', base: '#F8CBAE', deep: '#ECA480', outline: '#D58B6B', patch: '#F2B48E', paw: '#FFF9F4', earInner: '#FFB7C9', muzzle: null },
        dark: { hi: '#FFE7D6', base: '#B97A5C', deep: '#704436', outline: '#F2C7AE', patch: '#965E46', paw: '#FFEEDF', earInner: '#E79AB6', muzzle: null },
    },
    lilac: {
        light: { hi: '#F8F2FF', base: '#D4BDF2', deep: '#B394DD', outline: '#9777C7', patch: '#BE9FE6', paw: '#FBF7FF', earInner: '#FFC3DE', muzzle: null },
        dark: { hi: '#EEE2FF', base: '#8268AB', deep: '#4F3C70', outline: '#D6BEF6', patch: '#6A528F', paw: '#F5ECFF', earInner: '#E79AB6', muzzle: null },
    },
    tuxedo: {
        light: { hi: '#8F88A8', base: '#514B66', deep: '#37324A', outline: '#2E2A40', patch: '#6C6585', paw: '#FFFBF6', earInner: '#FFB5C8', muzzle: '#FFFBF6', face: '#FFF9FE', glint: '#2E2A40' },
        dark: { hi: '#B8B0D2', base: '#2D2840', deep: '#191524', outline: '#CFC6EA', patch: '#443D5C', paw: '#F9F3FF', earInner: '#E79AB6', muzzle: '#F9F3FF', face: '#FFF9FE', glint: '#241E33' },
    },
};

const sim = {
    running: false,
    width: 0,
    height: 0,
    dpr: 1,
    cx: 0,
    cy: 0,
    R: 100,
    time: 0,
    last: 0,
    coat: 'cream',
    cuddles: 0,
    total: 0,
    cuddled: false,
    purr: 0,
    purrSent: -1,
    petting: 0,
    petMeter: 0,
    trailCd: 0,
    knead: 0,
    lookX: 0,
    lookY: 0,
    lookTX: 0,
    lookTY: 0,
    gazeUntil: 0,
    tilt: 0,
    expr: 'content',
    exprUntil: 0,
    blinkAt: 2.2,
    blinkUntil: 0,
    sleeping: false,
    lastTouch: 0,
    earTwitch: 0,
    earTwitchAt: 3,
    hop: 0,
    hopV: 0,
    squeeze: 0,
    noseFlash: 0,
    particles: [],
    bokeh: [],
    nextAmbient: 2.6,
    pointer: null,
};

let canvas = null;
let ctx = null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDark = () => document.documentElement.dataset.theme === 'dark';

function scenePalette() {
    const dark = isDark();
    const cp = COAT_PAL[sim.coat][dark ? 'dark' : 'light'];
    const face = cp.face || (dark ? '#FFF6FD' : '#4E3B5C');
    const glint = cp.glint || (dark ? '#2A2238' : 'rgba(255,255,255,0.92)');
    return {
        dark,
        ...cp,
        face,
        glint,
        nose: dark ? '#FFB2CC' : '#FF8FB1',
        tongue: dark ? '#FF9EC2' : '#FF8FB5',
        blush: dark ? 'rgba(255,158,196,0.5)' : 'rgba(255,150,182,0.55)',
        shadow: dark ? 'rgba(0,0,0,0.45)' : 'rgba(120,90,130,0.2)',
        cushion: dark ? '#5B3D60' : '#F7C6DB',
        cushionDeep: dark ? '#472C4C' : '#E9A3C1',
        cushionSeam: dark ? '#8A648E' : '#FFF0F7',
        tassel: dark ? '#D89CBE' : '#FFE2EF',
        bgTop: dark ? '#261F3E' : '#FFF6FB',
        bgBottom: dark ? '#191524' : '#EEF6FF',
        glow: dark ? 'rgba(255,158,196,0.2)' : 'rgba(255,255,255,0.7)',
        bokehA: dark ? '#FFD3EA' : '#F3A9CE',
        bokehB: dark ? '#B9A3E0' : '#9CCBF0',
        heartColors: dark ? ['#FF9EC4', '#FFE08A', '#F3ECFF', cp.hi] : ['#FFC4DE', '#FFE3A1', '#FFFFFF', cp.hi],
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

function catBodyPath(R) {
    ctx.beginPath();
    ctx.moveTo(-R * 1.14, R * 0.34);
    ctx.bezierCurveTo(-R * 1.22, -R * 0.32, -R * 0.86, -R * 0.8, 0, -R * 0.8);
    ctx.bezierCurveTo(R * 0.86, -R * 0.8, R * 1.22, -R * 0.32, R * 1.14, R * 0.34);
    ctx.bezierCurveTo(R * 1.08, R * 0.8, R * 0.64, R * 0.9, 0, R * 0.9);
    ctx.bezierCurveTo(-R * 0.64, R * 0.9, -R * 1.08, R * 0.8, -R * 1.14, R * 0.34);
    ctx.closePath();
}

function nosePos() {
    const R = sim.R;
    return {
        x: sim.cx + sim.lookX * R * 0.04,
        y: sim.cy - sim.hop + sim.lookY * R * 0.024 + R * 0.035,
    };
}

function inCat(px, py, pad = 0) {
    const R = sim.R;
    const dx = (px - sim.cx) / (R * 1.2 + pad);
    const dy = (py - (sim.cy - sim.hop)) / (R * 0.98 + pad);
    return dx * dx + dy * dy <= 1;
}

function setExpr(name, duration) {
    sim.expr = name;
    sim.exprUntil = sim.time + duration;
}

function updateCounters() {
    const c = $('kitty-cuddles');
    const all = $('kitty-total');
    if (c) c.textContent = String(sim.cuddles);
    if (all) all.textContent = `✨ ${sim.total}`;
}

function updateSwatches() {
    document.querySelectorAll('#kitty-swatches .kitty-swatch').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.coat === sim.coat));
    });
}

function updateHint() {
    const hint = $('kitty-hint');
    if (!hint) return;
    if (sim.sleeping) hint.textContent = 'kitty is napping ♡ tap to wake her';
    else if (sim.cuddled) hint.textContent = 'purrrr… boop the nose too ♡';
    else hint.textContent = 'drag across the kitty to pet her ♡';
}

function seedBokeh() {
    sim.bokeh = [];
    for (let i = 0; i < 16; i += 1) {
        sim.bokeh.push({
            nx: Math.random(),
            ny: Math.random(),
            r: 0.5 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            tw: 0.5 + Math.random() * 0.9,
            speed: 0.012 + Math.random() * 0.022,
            alpha: 0.16 + Math.random() * 0.3,
            pink: Math.random() < 0.42,
        });
    }
}

function pushParticle(p) {
    if (sim.particles.length > 70) sim.particles.shift();
    sim.particles.push(p);
}

function spawnBurst(x, y, count = 6, power = 1) {
    const pal = scenePalette();
    const reduce = reducedMotion();
    const n = reduce ? Math.ceil(count / 2) : count;
    for (let i = 0; i < n; i += 1) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
        const speed = (32 + Math.random() * 66) * power;
        const life = 0.9 + Math.random() * 0.55;
        pushParticle({
            x: x + (Math.random() - 0.5) * sim.R * 0.3,
            y: y + (Math.random() - 0.5) * sim.R * 0.18,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 22,
            grav: 16,
            life,
            max: life,
            size: 3.2 + Math.random() * 3.2,
            kind: Math.random() < 0.52 ? 'heart' : Math.random() < 0.6 ? 'star' : 'dot',
            color: pal.heartColors[Math.floor(Math.random() * pal.heartColors.length)],
            rot: (Math.random() - 0.5) * 0.8,
            rotV: (Math.random() - 0.5) * 1.6,
            phase: Math.random() * Math.PI * 2,
            sway: 5 + Math.random() * 7,
        });
    }
}

function spawnTrailHeart(x, y) {
    const pal = scenePalette();
    const life = 0.8 + Math.random() * 0.45;
    pushParticle({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 26,
        vy: -26 - Math.random() * 24,
        grav: -8,
        life,
        max: life,
        size: 2.6 + Math.random() * 2.2,
        kind: Math.random() < 0.7 ? 'heart' : 'star',
        color: pal.heartColors[Math.floor(Math.random() * Math.min(3, pal.heartColors.length))],
        rot: (Math.random() - 0.5) * 0.7,
        rotV: (Math.random() - 0.5) * 1.2,
        phase: Math.random() * Math.PI * 2,
        sway: 6 + Math.random() * 6,
    });
}

function addCuddle() {
    sim.cuddles += 1;
    sim.total += 1;
    setStore('kittyCuddles', sim.total);
    updateCounters();
    setExpr('happy', 1.0);
    spawnBurst(sim.cx, sim.cy - sim.R * 0.3, 6, 0.95);
    vibrate(6);
    if (!sim.cuddled) {
        sim.cuddled = true;
        updateHint();
    }
}

function boopNose(pt) {
    sim.sleeping = false;
    sim.lastTouch = sim.time;
    setExpr('surprised', 0.95);
    sim.noseFlash = 1;
    sim.hopV = -sim.R * 0.9;
    spawnBurst(pt.x, pt.y - sim.R * 0.08, 5, 0.8);
    sfxMew();
    vibrate(7);
    updateHint();
}

function wakeUp(soft = false) {
    if (!sim.sleeping) return;
    sim.sleeping = false;
    sim.lastTouch = sim.time;
    if (!soft) {
        setExpr('surprised', 0.7);
        sfxTone(780, { dur: 0.11, type: 'sine', gain: 0.04, slideTo: 1040 });
        vibrate(5);
    }
    updateHint();
}

function applyPet(dist, x, y) {
    const R = sim.R;
    sim.lastTouch = sim.time;
    if (sim.sleeping) wakeUp(true);
    sim.petting = Math.min(1, sim.petting + dist * 1.35);
    sim.petMeter += dist;
    sim.trailCd -= dist;
    if (sim.trailCd <= 0) {
        sim.trailCd = R * 0.62;
        spawnTrailHeart(x, y);
    }
    const need = R * 2.35;
    if (sim.petMeter >= need) {
        sim.petMeter -= need;
        if (sim.petMeter > need) sim.petMeter = need * 0.5;
        addCuddle();
    }
}

function setCoat(coat, silent = false) {
    if (!COATS.includes(coat) || coat === sim.coat) return;
    sim.coat = coat;
    setStore('kittyCoat', coat);
    updateSwatches();
    sim.hopV = -sim.R * 1.5;
    sim.squeeze = 1;
    setExpr('happy', 0.95);
    spawnBurst(sim.cx, sim.cy - sim.R * 0.45, 7, 0.9);
    if (!silent) {
        vibrate(6);
        sfxChime(1046, { gain: 0.035, dur: 0.9, when: 0.05 });
        sfxTone(880, { dur: 0.12, type: 'sine', gain: 0.03, when: 0.02, slideTo: 1174 });
    }
}

function freshKitty() {
    wakeUp(true);
    sim.petting = 0;
    sim.petMeter = 0;
    sim.purr = 0;
    sim.hopV = -sim.R * 1.7;
    sim.squeeze = 1;
    sim.lastTouch = sim.time;
    setExpr('happy', 1.1);
    spawnBurst(sim.cx, sim.cy - sim.R * 0.4, 9, 1.0);
    sfxTone(720, { dur: 0.16, type: 'sine', gain: 0.04, slideTo: 980 });
    sfxChime(1244, { gain: 0.03, dur: 0.9, when: 0.06 });
    vibrate([5, 18, 8]);
}

function updateKitty(dt) {
    const R = sim.R;
    const reduce = reducedMotion();
    const p = sim.pointer;
    const holdingCat = Boolean(p && p.down && inCat(p.x, p.y));

    // petting energy decays softly when the finger stops / lifts
    if (holdingCat) {
        sim.petting = Math.min(1, Math.max(sim.petting, 0.3 + (reduce ? 0 : 0.05 * Math.sin(sim.time * 5))));
        sim.lastTouch = sim.time;
    } else {
        sim.petting = Math.max(0, sim.petting - dt * (0.6 + sim.petting * 0.55));
    }
    const purrTarget = sim.sleeping ? 0 : sim.petting;
    sim.purr += (purrTarget - sim.purr) * Math.min(1, dt * 5);
    if (sim.purr < 0.004) sim.purr = 0;

    // purr audio (throttled so we don't spam automation events)
    const wanted = sim.purr > 0.03 ? Math.round(sim.purr * 50) / 50 : 0;
    if (wanted !== sim.purrSent) {
        sim.purrSent = wanted;
        setPurr(wanted);
    }

    // knead + ear twitch + nose flash + hop/squeeze springs
    if (sim.purr > 0.24 && !sim.sleeping) sim.knead += dt * (4.5 + sim.purr * 5.5);
    sim.hopV += (-sim.hop * 120 - sim.hopV * 11) * dt;
    sim.hop += sim.hopV * dt;
    sim.squeeze *= Math.exp(-5.5 * dt);
    sim.noseFlash = Math.max(0, sim.noseFlash - dt * 2.4);
    sim.earTwitch = Math.max(0, sim.earTwitch - dt);
    if (sim.time > sim.earTwitchAt && !sim.sleeping) {
        sim.earTwitch = 0.38;
        sim.earTwitchAt = sim.time + 2.4 + Math.random() * 4.2;
    }

    // curl up for a nap after a while without cuddles
    if (!sim.sleeping && !holdingCat && sim.time - sim.lastTouch > NAP_AFTER && sim.purr < 0.06) {
        sim.sleeping = true;
        sim.petting = 0;
        sim.petMeter = 0;
        updateHint();
    }

    // gaze follows the pointer, then drifts back to the middle
    if (sim.time > sim.gazeUntil) {
        sim.lookTX = 0;
        sim.lookTY = 0;
    }
    const ease = Math.min(1, dt * 9);
    sim.lookX += (sim.lookTX - sim.lookX) * ease;
    sim.lookY += (sim.lookTY - sim.lookY) * ease;
    const tiltTarget = holdingCat ? sim.lookX * 0.055 : 0;
    sim.tilt += (tiltTarget - sim.tilt) * Math.min(1, dt * 6);

    // blink timer
    if (sim.time > sim.blinkAt) {
        sim.blinkUntil = sim.time + 0.16;
        sim.blinkAt = sim.time + 2.6 + Math.random() * 3.2;
    }

    // hearts, stars & sparkles
    for (let i = sim.particles.length - 1; i >= 0; i -= 1) {
        const q = sim.particles[i];
        q.life -= dt;
        if (q.life <= 0) { sim.particles.splice(i, 1); continue; }
        q.vy += q.grav * dt;
        q.vx *= Math.exp(-1.15 * dt);
        q.x += q.vx * dt + Math.sin(sim.time * 1.5 + q.phase) * q.sway * dt * 0.6;
        q.y += q.vy * dt;
        q.rot += q.rotV * dt;
    }
    if (sim.time > sim.nextAmbient) {
        if (sim.particles.length < 28) {
            if (sim.sleeping) {
                spawnBurst(sim.cx + R * 0.35, sim.cy - R * 0.55, 1, 0.3);
            } else {
                spawnBurst(sim.cx + (Math.random() - 0.5) * R * 1.3, sim.cy - R * 0.55, 1, 0.34);
            }
        }
        sim.nextAmbient = sim.time + (sim.sleeping ? 5.8 : 3.1) + Math.random() * (sim.sleeping ? 2 : 2.6);
    }
}

// ── drawing ────────────────────────────────────────────────────────────────

function drawBackdrop(pal) {
    const w = sim.width;
    const h = sim.height;
    const R = sim.R;
    const t = sim.time;
    const reduce = reducedMotion();

    // soft colour clouds
    ctx.save();
    const c1x = sim.cx + Math.sin(t * 0.16) * w * 0.22;
    const c1y = sim.cy - R * 1.25 + Math.cos(t * 0.13) * h * 0.05;
    const cloudA = ctx.createRadialGradient(c1x, c1y, 0, c1x, c1y, Math.max(w, h) * 0.42);
    cloudA.addColorStop(0, pal.dark ? 'rgba(185,163,224,0.26)' : 'rgba(243,201,227,0.5)');
    cloudA.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloudA;
    ctx.fillRect(0, 0, w, h);
    const c2x = sim.cx - w * 0.3 + Math.cos(t * 0.18) * w * 0.08;
    const c2y = sim.cy + h * 0.3 + Math.sin(t * 0.15) * h * 0.04;
    const cloudB = ctx.createRadialGradient(c2x, c2y, 0, c2x, c2y, Math.max(w, h) * 0.4);
    cloudB.addColorStop(0, pal.dark ? 'rgba(110,130,200,0.2)' : 'rgba(180,220,248,0.42)');
    cloudB.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloudB;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // twinkling dust
    ctx.save();
    for (const b of sim.bokeh) {
        const drift = reduce ? 0 : t * b.speed;
        const yWrap = ((b.ny - drift) % 1 + 1) % 1;
        const px = b.nx * w + Math.sin(t * 0.2 + b.phase) * 9;
        const py = yWrap * h;
        const tw = 0.55 + 0.45 * Math.sin(t * b.tw + b.phase);
        ctx.globalAlpha = clamp(b.alpha * (0.35 + 0.65 * tw), 0, 1);
        ctx.fillStyle = b.pink ? pal.bokehA : pal.bokehB;
        ctx.beginPath();
        ctx.arc(px, py, b.r * (0.85 + 0.25 * tw), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawCushion(pal, R) {
    const x = sim.cx;
    const y = sim.cy + R * 0.97;
    ctx.save();
    // shadow on the floor
    ctx.fillStyle = pal.shadow;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y + R * 0.32, R * 1.44, R * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // tassels at both sides
    ctx.fillStyle = pal.tassel;
    ctx.strokeStyle = pal.tassel;
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
        const tx = x + side * R * 1.58;
        const ty = y + R * 0.02;
        ctx.beginPath();
        ctx.arc(tx, ty, R * 0.085, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = Math.max(2, R * 0.034);
        [-0.3, 0, 0.3].forEach((a) => {
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx + side * Math.cos(a) * R * 0.17, ty + Math.sin(a) * R * 0.2 + R * 0.04);
            ctx.stroke();
        });
    });
    // cushion body
    const g = ctx.createRadialGradient(x - R * 0.42, y - R * 0.2, R * 0.08, x, y, R * 1.7);
    g.addColorStop(0, pal.cushion);
    g.addColorStop(1, pal.cushionDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, R * 1.58, R * 0.43, 0, 0, Math.PI * 2);
    ctx.fill();
    // seam stitch
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = pal.cushionSeam;
    ctx.lineWidth = Math.max(1.8, R * 0.03);
    ctx.setLineDash([Math.max(3, R * 0.06), Math.max(4, R * 0.07)]);
    ctx.beginPath();
    ctx.ellipse(x, y + R * 0.02, R * 1.26, R * 0.28, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
    ctx.setLineDash([]);
    // top gloss
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.4, R * 0.046);
    ctx.beginPath();
    ctx.ellipse(x, y, R * 1.32, R * 0.3, 0, Math.PI * 1.08, Math.PI * 1.38);
    ctx.stroke();
    ctx.restore();
}

function drawTail(pal, R, t, reduce) {
    const sway = reduce ? 0 : Math.sin(t * 1.5) * 0.13 + Math.sin(sim.knead) * 0.04;
    ctx.save();
    ctx.translate(R * 0.84, R * 0.56);
    ctx.rotate(sway);
    ctx.lineCap = 'round';
    const path = () => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(R * 0.44, R * 0.06, R * 0.64, -R * 0.32, R * 0.36, -R * 0.6);
    };
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = R * 0.28 + Math.max(3, R * 0.07);
    path();
    ctx.stroke();
    ctx.strokeStyle = pal.base;
    ctx.lineWidth = R * 0.28;
    path();
    ctx.stroke();
    ctx.fillStyle = pal.paw;
    ctx.beginPath();
    ctx.arc(R * 0.36, -R * 0.6, R * 0.145, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawEars(pal, R, twitch, perk) {
    const spread = perk * 0.1;
    [[-1, 0], [1, 1]].forEach(([side, idx]) => {
        const tx = side * (0.64 + perk * 0.05) * R;
        const ty = (-0.58 - perk * 0.03) * R;
        const tw = twitch * (idx === 0 ? 1 : -0.6);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(side * (0.17 + spread + tw));
        const w = R * 0.36;
        const h = R * (0.58 + perk * 0.04);
        ctx.beginPath();
        ctx.moveTo(-w, R * 0.06);
        ctx.quadraticCurveTo(-w * 0.72, -h * 0.62, 0, -h);
        ctx.quadraticCurveTo(w * 0.72, -h * 0.62, w, R * 0.06);
        ctx.closePath();
        ctx.fillStyle = pal.base;
        ctx.fill();
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = Math.max(2, R * 0.032);
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-w * 0.55, -R * 0.02);
        ctx.quadraticCurveTo(-w * 0.4, -h * 0.5, 0, -h * 0.74);
        ctx.quadraticCurveTo(w * 0.4, -h * 0.5, w * 0.55, -R * 0.02);
        ctx.closePath();
        ctx.fillStyle = pal.earInner;
        ctx.fill();
        ctx.restore();
    });
}

function drawBody(pal, R) {
    ctx.save();
    catBodyPath(R);
    const fill = ctx.createRadialGradient(-R * 0.3, -R * 0.42, R * 0.08, 0, 0, R * 1.5);
    fill.addColorStop(0, pal.hi);
    fill.addColorStop(0.5, pal.base);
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

    // soft bottom shade
    const depth = ctx.createLinearGradient(0, -R * 0.2, 0, R * 0.95);
    depth.addColorStop(0, 'rgba(255,255,255,0)');
    depth.addColorStop(1, pal.dark ? 'rgba(0,0,0,0.18)' : 'rgba(110,80,110,0.12)');
    ctx.fillStyle = depth;
    ctx.fillRect(-R * 1.4, -R, R * 2.8, R * 2.1);

    // chest / belly patch
    ctx.save();
    ctx.globalAlpha = pal.muzzle ? 0.96 : 0.24;
    ctx.fillStyle = pal.muzzle || pal.paw;
    ctx.beginPath();
    ctx.ellipse(0, R * 0.48, pal.muzzle ? R * 0.7 : R * 0.62, pal.muzzle ? R * 0.56 : R * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (pal.muzzle) {
        // tuxedo blaze up between the eyes
        ctx.beginPath();
        ctx.moveTo(-R * 0.2, -R * 0.1);
        ctx.quadraticCurveTo(R * 0.1, -R * 0.42, R * 0.22, -R * 0.08);
        ctx.quadraticCurveTo(0, R * 0.02, -R * 0.2, -R * 0.1);
        ctx.fill();
    }
    ctx.restore();

    // coat stripes on the forehead
    ctx.save();
    ctx.strokeStyle = pal.patch;
    ctx.globalAlpha = 0.85;
    ctx.lineCap = 'round';
    ctx.lineWidth = R * 0.062;
    [-1, 0, 1].forEach((k) => {
        const bx = k * R * 0.15;
        ctx.beginPath();
        ctx.moveTo(bx * 0.7, -R * 0.8);
        ctx.lineTo(bx * 0.45, k === 0 ? -R * 0.6 : -R * 0.56);
        ctx.stroke();
    });
    ctx.restore();

    // glossy highlight
    ctx.save();
    ctx.globalAlpha = pal.muzzle ? 0.2 : 0.42;
    ctx.fillStyle = pal.dark ? 'rgba(255,255,255,0.5)' : '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-R * 0.52, -R * 0.48, R * 0.3, R * 0.115, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // outline
    ctx.save();
    catBodyPath(R);
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = Math.max(2, R * 0.03);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
}

function drawPaws(pal, R, sleeping) {
    const knead = sim.knead;
    [-1, 1].forEach((side, idx) => {
        const idle = sleeping ? 0 : Math.sin(sim.time * 1.1 + idx * 2) * 0.012;
        const off = sleeping ? 0 : Math.sin(knead + (idx === 0 ? 0 : Math.PI)) * 0.055;
        const px = side * R * (sleeping ? 0.3 : 0.34);
        const py = R * (0.85 + idle + Math.max(0, off) * 0.6);
        const prx = R * 0.235;
        const pry = R * 0.165;
        ctx.save();
        ctx.fillStyle = pal.paw;
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = Math.max(1.8, R * 0.026);
        ctx.globalAlpha = 0.97;
        ctx.beginPath();
        ctx.ellipse(px, py, prx, pry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55;
        ctx.stroke();
        // toe beans
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = Math.max(1.3, R * 0.02);
        ctx.lineCap = 'round';
        [-0.07, 0.07].forEach((dx) => {
            ctx.beginPath();
            ctx.moveTo(px + dx * R, py - R * 0.06);
            ctx.lineTo(px + dx * R, py + R * 0.045);
            ctx.stroke();
        });
        ctx.restore();
    });
}

function drawKittyFace(pal, R, fstate, reduce) {
    const lookX = sim.lookX;
    const lookY = sim.lookY;
    const lx = lookX * R * 0.045;
    const ly = lookY * R * 0.03;
    const eyeY = ly - R * 0.13;
    const eyeL = lx - R * 0.33;
    const eyeR = lx + R * 0.33;
    const lw = Math.max(2.2, R * 0.036);
    const nx = lx * 0.85;
    const ny = ly + R * 0.04;
    const my = ny + R * 0.075;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = pal.face;
    ctx.fillStyle = pal.face;

    // whiskers
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.strokeStyle = pal.face;
    ctx.lineWidth = Math.max(1.3, R * 0.017);
    const fan = fstate === 'surprised' ? 0.05 * R : 0;
    [-1, 1].forEach((side) => {
        const bx = lx + side * R * 0.54;
        const by = ly + R * 0.1;
        [0, 1].forEach((k) => {
            ctx.beginPath();
            ctx.moveTo(bx, by + k * R * 0.055);
            ctx.quadraticCurveTo(
                bx + side * R * 0.26,
                by + k * R * 0.05 - R * 0.02 * side + (k === 0 ? fan : -fan),
                bx + side * R * 0.46,
                by + (k === 0 ? -R * 0.005 : R * 0.09) + (k === 0 ? fan * 1.6 : -fan * 0.8),
            );
            ctx.stroke();
        });
    });
    ctx.restore();

    // blush
    const blushAlpha = clamp(0.5 + sim.purr * 0.4 + (fstate === 'happy' ? 0.15 : 0), 0, 0.95);
    ctx.save();
    ctx.globalAlpha = blushAlpha;
    ctx.fillStyle = pal.blush;
    ctx.beginPath();
    ctx.ellipse(lx - R * 0.58, ly + R * 0.115, R * 0.12, R * 0.062, 0, 0, Math.PI * 2);
    ctx.ellipse(lx + R * 0.58, ly + R * 0.115, R * 0.12, R * 0.062, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // eyes
    ctx.lineWidth = lw;
    ctx.strokeStyle = pal.face;
    ctx.fillStyle = pal.face;
    const drawArcEye = (ex, ey, s) => { // happy closed eye ∩
        ctx.beginPath();
        ctx.arc(ex, ey + s * 0.55, s, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
    };
    const drawClosedEye = (ex, ey, s) => { // sleepy / blink closed eye ∪
        ctx.beginPath();
        ctx.arc(ex, ey - s * 0.45, s, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
    };
    const drawDotEye = (ex, ey, rx, ry) => {
        ctx.fillStyle = pal.face;
        ctx.beginPath();
        ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.glint;
        ctx.beginPath();
        ctx.arc(ex - rx * 0.32, ey - ry * 0.34, Math.min(rx, ry) * 0.38, 0, Math.PI * 2);
        ctx.fill();
    };
    if (fstate === 'sleepy' || fstate === 'blink') {
        drawClosedEye(eyeL, eyeY, R * 0.075);
        drawClosedEye(eyeR, eyeY, R * 0.075);
    } else if (fstate === 'happy') {
        drawArcEye(eyeL, eyeY, R * 0.08);
        drawArcEye(eyeR, eyeY, R * 0.08);
    } else if (fstate === 'surprised') {
        drawDotEye(eyeL, eyeY - R * 0.005, R * 0.082, R * 0.094);
        drawDotEye(eyeR, eyeY - R * 0.005, R * 0.082, R * 0.094);
    } else {
        drawDotEye(eyeL, eyeY, R * 0.07, R * 0.088);
        drawDotEye(eyeR, eyeY, R * 0.07, R * 0.088);
    }

    // nose (the boop spot ♡)
    ctx.save();
    ctx.fillStyle = pal.nose;
    ctx.beginPath();
    ctx.moveTo(nx - R * 0.078, ny - R * 0.03);
    ctx.quadraticCurveTo(nx, ny - R * 0.072, nx + R * 0.078, ny - R * 0.03);
    ctx.quadraticCurveTo(nx + R * 0.056, ny + R * 0.058, nx, ny + R * 0.07);
    ctx.quadraticCurveTo(nx - R * 0.056, ny + R * 0.058, nx - R * 0.078, ny - R * 0.03);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(nx - R * 0.02, ny - R * 0.025, R * 0.022, R * 0.013, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // mouth
    ctx.lineWidth = Math.max(2, R * 0.03);
    ctx.strokeStyle = pal.face;
    ctx.fillStyle = pal.face;
    if (fstate === 'happy') {
        // little open happy mouth + tongue
        ctx.beginPath();
        ctx.moveTo(nx - R * 0.095, my - R * 0.005);
        ctx.quadraticCurveTo(nx - R * 0.06, my + R * 0.018, nx, my + R * 0.008);
        ctx.quadraticCurveTo(nx + R * 0.06, my + R * 0.018, nx + R * 0.095, my - R * 0.005);
        ctx.quadraticCurveTo(nx, my + R * 0.17, nx - R * 0.095, my - R * 0.005);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = pal.tongue;
        ctx.beginPath();
        ctx.ellipse(nx, my + R * 0.105, R * 0.062, R * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else if (fstate === 'surprised') {
        ctx.beginPath();
        ctx.arc(nx, my + R * 0.045, R * 0.05, 0, Math.PI * 2);
        ctx.stroke();
    } else if (fstate === 'sleepy') {
        // tiny relaxed mouth
        ctx.beginPath();
        ctx.moveTo(nx - R * 0.05, my + R * 0.022);
        ctx.quadraticCurveTo(nx, my + R * 0.05, nx + R * 0.05, my + R * 0.022);
        ctx.stroke();
    } else {
        // little "ω" cat mouth
        ctx.beginPath();
        ctx.moveTo(nx, ny + R * 0.066);
        ctx.lineTo(nx, my);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(nx - R * 0.086, my);
        ctx.quadraticCurveTo(nx - R * 0.048, my + R * 0.062, nx, my + R * 0.01);
        ctx.quadraticCurveTo(nx + R * 0.048, my + R * 0.062, nx + R * 0.086, my);
        ctx.stroke();
    }

    // tiny sparkle when the nose is freshly booped
    if (sim.noseFlash > 0.02) {
        ctx.save();
        ctx.globalAlpha = clamp(sim.noseFlash, 0, 1) * 0.9;
        ctx.fillStyle = '#FFFFFF';
        starPath(ctx, nx + R * 0.13, ny - R * 0.09, R * 0.075 * (0.6 + sim.noseFlash * 0.5));
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}

function drawKitty() {
    if (!ctx) return;
    const w = sim.width;
    const h = sim.height;
    const pal = scenePalette();
    const R = sim.R;
    const t = sim.time;
    const reduce = reducedMotion();

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, pal.bgTop);
    bg.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    drawBackdrop(pal);

    // warm spot of light behind the kitty
    const glow = ctx.createRadialGradient(sim.cx, sim.cy - R * 0.1, R * 0.1, sim.cx, sim.cy, R * 2.35);
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    drawCushion(pal, R);

    const by = sim.cy - sim.hop;
    // shadow under the loaf on the cushion
    ctx.save();
    ctx.fillStyle = pal.shadow;
    ctx.beginPath();
    ctx.ellipse(sim.cx, Math.min(by + R * 0.86, sim.cy + R * 0.86), R * 0.98, R * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // face expression
    let fstate;
    if (sim.sleeping) fstate = 'sleepy';
    else if (t < sim.exprUntil) fstate = sim.expr;
    else if (t < sim.blinkUntil) fstate = 'blink';
    else if (sim.purr > 0.26) fstate = 'happy';
    else fstate = 'content';

    const breath = sim.sleeping
        ? 1 + (reduce ? 0 : 0.026 * Math.sin(t * 0.85))
        : 1 + (reduce ? 0 : 0.013 * Math.sin(t * 1.5));
    const purrVib = reduce ? 0 : Math.sin(t * 31) * 0.0035 * sim.purr;
    const sq = sim.squeeze;
    const perk = fstate === 'surprised' ? 1 : 0;
    const tw = sim.earTwitch > 0 ? Math.sin(clamp(1 - sim.earTwitch / 0.38, 0, 1) * Math.PI) * 0.14 : 0;

    ctx.save();
    ctx.translate(sim.cx, by);
    ctx.rotate(sim.tilt + (reduce ? 0 : Math.sin(t * 0.65) * 0.012));
    ctx.scale((1 + sq * 0.075 + purrVib) * (2 - breath), (1 - sq * 0.06) * breath);

    drawTail(pal, R, t, reduce);
    drawEars(pal, R, tw, perk);
    drawBody(pal, R);
    drawPaws(pal, R, sim.sleeping);
    drawKittyFace(pal, R, fstate, reduce);
    ctx.restore();

    // floating hearts, stars & sparkles
    for (const q of sim.particles) {
        const k = clamp(q.life / q.max, 0, 1);
        const born = 1 - k;
        const a = Math.min(1, born * 6) * Math.min(1, k * 2.2);
        const sz = q.size * (0.55 + 0.45 * Math.min(1, born * 4));
        ctx.save();
        ctx.globalAlpha = a * 0.95;
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot + Math.sin(t * 1.2 + q.phase) * 0.22);
        ctx.fillStyle = q.color;
        if (q.kind === 'heart') {
            heartPath(ctx, 0, 0, sz * 2);
            ctx.fill();
        } else if (q.kind === 'star') {
            starPath(ctx, 0, 0, sz * 1.2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, sz * 0.65, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // sleepy floating z z
    if (sim.sleeping) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 3; i += 1) {
            const u = ((t * (reduce ? 0.12 : 0.34) + i / 3) % 1 + 1) % 1;
            const zx = sim.cx + R * (0.56 + u * 0.44 + Math.sin(u * 6.3 + i) * 0.06);
            const zy = by - R * (0.72 + u * 0.56);
            const za = Math.sin(u * Math.PI);
            ctx.globalAlpha = za * 0.85;
            ctx.fillStyle = pal.face;
            ctx.font = `700 ${Math.round(R * (0.17 + u * 0.12))}px 'Quicksand', sans-serif`;
            ctx.fillText('z', zx, zy);
        }
        ctx.restore();
    }
}

function kittyLoop(ts) {
    if (!sim.running) return;
    if (!sim.last) sim.last = ts;
    const dt = clamp((ts - sim.last) / 1000, 0.001, 0.04);
    sim.last = ts;
    sim.time += dt;
    updateKitty(dt);
    drawKitty();
    state.kittyLoopId = requestAnimationFrame(kittyLoop);
}

export function resizeKitty() {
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
    sim.cy = h * 0.54;
    sim.R = clamp(Math.min(w, h) * 0.26, 62, 132);
}

export function startKitty() {
    stopKitty();
    sim.total = Number(getStore('kittyCuddles', 0)) || 0;
    sim.cuddles = 0;
    sim.cuddled = false;
    sim.time = 0;
    sim.last = 0;
    sim.purr = 0;
    sim.purrSent = -1;
    sim.petting = 0;
    sim.petMeter = 0;
    sim.trailCd = 0;
    sim.knead = 0;
    sim.lookX = 0;
    sim.lookY = 0;
    sim.lookTX = 0;
    sim.lookTY = 0;
    sim.gazeUntil = 0;
    sim.tilt = 0;
    sim.expr = 'content';
    sim.exprUntil = 0;
    sim.blinkAt = 2.2;
    sim.blinkUntil = 0;
    sim.sleeping = false;
    sim.lastTouch = 0;
    sim.earTwitch = 0;
    sim.earTwitchAt = 3;
    sim.hop = 0;
    sim.hopV = 0;
    sim.squeeze = 0;
    sim.noseFlash = 0;
    sim.particles = [];
    sim.nextAmbient = 2.6;
    sim.pointer = null;
    const savedCoat = getStore('kittyCoat', 'cream');
    sim.coat = COATS.includes(savedCoat) ? savedCoat : 'cream';
    seedBokeh();
    resizeKitty();
    updateSwatches();
    updateCounters();
    updateHint();
    sim.running = true;
    drawKitty();
    state.kittyLoopId = requestAnimationFrame(kittyLoop);
}

export function stopKitty() {
    sim.running = false;
    sim.pointer = null;
    setPurr(0);
    stopPurr();
    sim.purrSent = -1;
    if (state.kittyLoopId) {
        cancelAnimationFrame(state.kittyLoopId);
        state.kittyLoopId = null;
    }
}

export function setupKitty() {
    canvas = $('kitty-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const localPoint = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const updateLook = (pt) => {
        sim.lookTX = clamp((pt.x - sim.cx) / (sim.R * 1.7), -1, 1);
        sim.lookTY = clamp((pt.y - (sim.cy - sim.hop)) / (sim.R * 1.7), -1, 1);
        sim.gazeUntil = sim.time + 2.4;
    };

    canvas.addEventListener('pointerdown', (e) => {
        if (state.currentScreen !== 'kitty') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.pointerType !== 'mouse') e.preventDefault();
        if (sim.pointer && sim.pointer.down) return;
        const pt = localPoint(e);
        updateLook(pt);
        sim.pointer = {
            id: e.pointerId,
            x: pt.x,
            y: pt.y,
            lastX: pt.x,
            lastY: pt.y,
            down: true,
            moved: 0,
        };
        sim.trailCd = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch { /* not fatal */ }
        const nose = nosePos();
        const R = sim.R;
        const onNose = Math.hypot(pt.x - nose.x, pt.y - nose.y) <= Math.max(R * 0.34, 26);
        // asleep? a tap wakes her up first (booping the nose wakes her with a mew)
        if (sim.sleeping) wakeUp(onNose);
        sim.lastTouch = sim.time;
        if (onNose) {
            sim.pointer.booped = true;
            boopNose(pt);
        } else if (inCat(pt.x, pt.y, R * 0.08)) {
            sim.petting = Math.min(1, sim.petting + 0.22);
        }
    });

    canvas.addEventListener('pointermove', (e) => {
        const pt = localPoint(e);
        if (state.currentScreen === 'kitty') updateLook(pt);
        const p = sim.pointer;
        if (!p || !p.down || e.pointerId !== p.id) return;
        const dx = pt.x - p.lastX;
        const dy = pt.y - p.lastY;
        const dist = Math.hypot(dx, dy);
        p.x = pt.x;
        p.y = pt.y;
        p.lastX = pt.x;
        p.lastY = pt.y;
        p.moved += dist;
        if (dist > 0.5 && inCat(pt.x, pt.y, sim.R * 0.16)) applyPet(dist, pt.x, pt.y);
    });

    const release = (e) => {
        const p = sim.pointer;
        if (!p || (e && e.pointerId !== p.id)) return;
        p.down = false;
        try {
            if (canvas.hasPointerCapture?.(p.id)) canvas.releasePointerCapture(p.id);
        } catch { /* ignore */ }
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => {
        if (!sim.pointer || !sim.pointer.down) {
            sim.lookTX = 0;
            sim.lookTY = 0;
            sim.gazeUntil = 0;
        }
    });
    canvas.addEventListener('touchmove', (e) => {
        if (state.currentScreen === 'kitty') e.preventDefault();
    }, { passive: false });
    window.addEventListener('blur', () => {
        if (sim.pointer) sim.pointer.down = false;
    });

    document.querySelectorAll('#kitty-swatches .kitty-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (state.currentScreen !== 'kitty') return;
            setCoat(btn.dataset.coat);
        });
    });

    $('kitty-reset')?.addEventListener('click', () => {
        if (state.currentScreen !== 'kitty') return;
        freshKitty();
    });

    $('kitty-back-btn')?.addEventListener('click', () => {
        stopKitty();
        showScreen('home');
    });
}
