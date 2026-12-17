// catch my hearts ♡ — drag a little jar, catch hearts/stars/gold, dodge rain clouds.
import { state } from '../state.js';
import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { vibrate } from '../lib/ui.js';
import { sfxNotes, sfxTone } from '../lib/sfx.js';

const ROUND_SECONDS = 45;

const ITEMS = {
    heart: { base: 1, r: 13 },
    star: { base: 2, r: 13 },
    gold: { base: 5, r: 14 },
    cloud: { base: -2, r: 16 },
};

let canvas = null;
let ctx = null;
let lastTimeText = '';

const catcher = {
    running: false,
    width: 0,
    height: 0,
    dpr: 1,
    score: 0,
    best: 0,
    elapsed: 0,
    timeLeft: ROUND_SECONDS,
    combo: 0,
    spawnTimer: 0,
    items: [],
    particles: [],
    floats: [],
    keys: new Set(),
    lastTs: 0,
    shake: 0,
    player: { x: 0, targetX: 0, y: 0, w: 70, h: 50 },
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function palette() {
    const dark = document.documentElement.dataset.theme === 'dark';
    return dark
        ? {
            top: '#1E2C3A', bottom: '#2A1E2E',
            hill: 'rgba(201,169,232,0.10)', hill2: 'rgba(240,169,198,0.07)',
            jarBody: 'rgba(243,236,255,0.14)', jarEdge: '#C9BBDD', jarLid: '#C9A9E8', jarShine: 'rgba(255,255,255,0.32)', jarHeart: '#F0A9C6',
            heart: '#F0A9C6', heartShine: '#FFD9E8',
            star: '#FFD98A', starEdge: '#FFEBC2',
            gold: '#FFCF6E', goldEdge: '#FFF0C8',
            cloud: '#6E6488', cloudShine: '#8E84AA', cloudFace: '#2A2339',
            floatPink: '#FFB7D5', floatGold: '#FFD98A', floatPurple: '#D9BEF5', floatMuted: '#B3A6C9',
        }
        : {
            top: '#EAF6FD', bottom: '#FCE3EE',
            hill: 'rgba(216,199,242,0.38)', hill2: 'rgba(248,207,223,0.45)',
            jarBody: 'rgba(255,253,255,0.78)', jarEdge: '#8666A5', jarLid: '#D8C7F2', jarShine: 'rgba(255,255,255,0.95)', jarHeart: '#E9A9C6',
            heart: '#F29CC4', heartShine: '#FFD3E6',
            star: '#FFC978', starEdge: '#FFE2A8',
            gold: '#FFB84D', goldEdge: '#FFE9BE',
            cloud: '#B9C9E6', cloudShine: '#D7E3F5', cloudFace: '#5D6E93',
            floatPink: '#D9689A', floatGold: '#C4841C', floatPurple: '#8666A5', floatMuted: '#7A648C',
        };
}

function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.38);
    c.bezierCurveTo(x - s * 0.62, y - s * 0.02, x - s * 0.46, y - s * 0.58, x, y - s * 0.22);
    c.bezierCurveTo(x + s * 0.46, y - s * 0.58, x + s * 0.62, y - s * 0.02, x, y + s * 0.38);
    c.closePath();
}

function starPath(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.46;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
}

function comboMultiplier() {
    if (catcher.combo >= 8) return 3;
    if (catcher.combo >= 4) return 2;
    return 1;
}

function updateComboBadge() {
    const badge = $('catcher-combo');
    if (!badge) return;
    const mult = comboMultiplier();
    if (mult > 1 && catcher.running) {
        badge.textContent = `combo x${mult} ♡`;
        badge.classList.add('on');
    } else {
        badge.classList.remove('on');
    }
}

function setTimeText() {
    const el = $('catcher-time-display');
    if (!el) return;
    const text = Math.ceil(catcher.timeLeft) + 's';
    if (text !== lastTimeText) {
        lastTimeText = text;
        el.textContent = text;
    }
    el.classList.toggle('low', catcher.running && catcher.timeLeft <= 10);
}

function addFloat(x, y, text, color) {
    catcher.floats.push({ x, y, text, color, life: 0.9, max: 0.9 });
}

function burst(x, y, type) {
    const p = palette();
    const colors = type === 'cloud'
        ? [p.cloud, p.cloudShine]
        : type === 'gold'
            ? [p.gold, p.goldEdge, p.heart]
            : type === 'star'
                ? [p.star, p.starEdge, p.floatPurple]
                : [p.heart, p.heartShine, p.starEdge];
    const count = reducedMotion() ? 3 : 10;
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 140;
        catcher.particles.push({
            x, y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 50,
            life: 0.45 + Math.random() * 0.3,
            max: 0.75,
            size: 3 + Math.random() * 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            kind: Math.random() < 0.5 ? 'heart' : 'spark',
        });
    }
}

function spawnItem() {
    const c = catcher;
    const roll = Math.random();
    let type = 'heart';
    if (roll < 0.2) type = 'cloud';
    else if (roll < 0.27) type = 'gold';
    else if (roll < 0.47) type = 'star';

    const scale = c.width < 330 ? 0.88 : 1;
    const radius = ITEMS[type].r * scale;
    const x = radius + 12 + Math.random() * Math.max(1, c.width - 2 * radius - 24);
    const speed = c.height * (0.26 + Math.random() * 0.1) * (1 + Math.min(c.elapsed / ROUND_SECONDS, 1) * 0.35);
    c.items.push({
        type, x, y: -radius - 8, r: radius, vy: speed,
        wobble: Math.random() * Math.PI * 2,
        wobbleAmp: 6 + Math.random() * 10,
        drawX: x,
    });
}

function catchItem(item) {
    const c = catcher;
    const x = item.drawX ?? item.x;
    const p = palette();
    if (item.type === 'cloud') {
        c.score = Math.max(0, c.score - 2);
        c.combo = 0;
        c.shake = reducedMotion() ? 0 : 0.3;
        addFloat(x, item.y, '-2', p.floatMuted);
        burst(x, item.y, 'cloud');
        sfxTone(190, { dur: 0.18, type: 'sawtooth', gain: 0.035, slideTo: 120 });
        vibrate([18, 30, 12]);
    } else {
        c.combo += 1;
        const mult = comboMultiplier();
        const pts = ITEMS[item.type].base * mult;
        c.score += pts;
        const color = item.type === 'gold' ? p.floatGold : item.type === 'star' ? p.floatPurple : p.floatPink;
        addFloat(x, item.y, '+' + pts, color);
        burst(x, item.y, item.type);
        if (item.type === 'gold') sfxNotes([740, 988, 1318], { dur: 0.12, gain: 0.055, gap: 0.06 });
        else if (item.type === 'star') sfxNotes([660, 880], { dur: 0.1, gain: 0.05, gap: 0.05 });
        else sfxTone(520 + Math.min(c.combo, 8) * 45, { dur: 0.1, gain: 0.055, slideTo: 760 });
        vibrate(item.type === 'gold' ? [8, 24, 12] : item.type === 'star' ? 8 : 6);
    }
    const scoreEl = $('catcher-score-display');
    if (scoreEl) scoreEl.textContent = String(c.score);
    updateComboBadge();
    if (c.score > c.best) {
        c.best = c.score;
        setStore('catcherBest', c.best);
        const high = $('catcher-high-display');
        if (high) high.textContent = '🏆 ' + c.best;
    }
}

function updateCatcher(dt) {
    const c = catcher;
    c.elapsed += dt;
    c.timeLeft = Math.max(0, ROUND_SECONDS - c.elapsed);
    setTimeText();
    if (c.shake > 0) c.shake = Math.max(0, c.shake - dt);

    // movement: keyboard steers directly, otherwise ease toward the pointer
    const half = c.player.w / 2;
    let dir = 0;
    if (c.keys.has('ArrowLeft') || c.keys.has('a') || c.keys.has('A')) dir -= 1;
    if (c.keys.has('ArrowRight') || c.keys.has('d') || c.keys.has('D')) dir += 1;
    if (dir !== 0) {
        c.player.x += dir * c.width * 1.35 * dt;
        c.player.targetX = c.player.x;
    } else {
        c.player.x += (c.player.targetX - c.player.x) * Math.min(1, dt * 16);
    }
    c.player.x = clamp(c.player.x, half, c.width - half);
    c.player.targetX = clamp(c.player.targetX, half, c.width - half);

    // spawn
    c.spawnTimer -= dt;
    if (c.spawnTimer <= 0) {
        spawnItem();
        c.spawnTimer = Math.max(0.46, 0.84 - c.elapsed * 0.008) * (0.85 + Math.random() * 0.3);
    }

    // items
    const jarLeft = c.player.x - c.player.w / 2 + 8;
    const jarRight = c.player.x + c.player.w / 2 - 8;
    const jarTop = c.player.y + 2;
    const jarBottom = c.player.y + c.player.h;
    for (let i = c.items.length - 1; i >= 0; i--) {
        const item = c.items[i];
        item.y += item.vy * dt;
        item.wobble += dt * 2.2;
        item.drawX = item.x + Math.sin(item.wobble) * item.wobbleAmp * 0.45;
        if (item.y + item.r * 0.6 >= jarTop && item.y - item.r * 0.4 <= jarBottom
            && item.drawX + item.r * 0.65 > jarLeft && item.drawX - item.r * 0.65 < jarRight) {
            c.items.splice(i, 1);
            catchItem(item);
            continue;
        }
        if (item.y - item.r > c.height + 12) {
            if (item.type !== 'cloud' && c.combo > 0) {
                c.combo = 0;
                updateComboBadge();
            }
            c.items.splice(i, 1);
        }
    }

    // particles
    for (let i = c.particles.length - 1; i >= 0; i--) {
        const pt = c.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) { c.particles.splice(i, 1); continue; }
        pt.vy += 320 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
    }
    // floating score text
    for (let i = c.floats.length - 1; i >= 0; i--) {
        const fl = c.floats[i];
        fl.life -= dt;
        if (fl.life <= 0) { c.floats.splice(i, 1); continue; }
        fl.y -= 38 * dt;
    }
}

function drawCloud(c, x, y, r, p) {
    c.fillStyle = p.cloud;
    c.beginPath();
    c.arc(x - r * 0.55, y + r * 0.14, r * 0.55, 0, Math.PI * 2);
    c.arc(x, y - r * 0.16, r * 0.68, 0, Math.PI * 2);
    c.arc(x + r * 0.58, y + r * 0.12, r * 0.52, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = p.cloudShine;
    c.beginPath();
    c.arc(x - r * 0.14, y - r * 0.32, r * 0.26, 0, Math.PI * 2);
    c.fill();
    // tiny grumpy face
    c.fillStyle = p.cloudFace;
    c.beginPath();
    c.arc(x - r * 0.2, y + r * 0.1, r * 0.075, 0, Math.PI * 2);
    c.arc(x + r * 0.2, y + r * 0.1, r * 0.075, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = p.cloudFace;
    c.lineWidth = Math.max(1.4, r * 0.07);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - r * 0.13, y + r * 0.3);
    c.quadraticCurveTo(x, y + r * 0.2, x + r * 0.13, y + r * 0.3);
    c.stroke();
}

function drawJar(c, p) {
    const pl = catcher.player;
    const x = pl.x;
    const y = pl.y;
    const w = pl.w;
    const h = pl.h;

    c.save();
    c.shadowColor = 'rgba(78,59,92,0.18)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 5;
    c.fillStyle = p.jarBody;
    c.beginPath();
    c.roundRect(x - w / 2, y, w, h, h * 0.32);
    c.fill();
    c.restore();

    // lid
    c.fillStyle = p.jarLid;
    c.beginPath();
    c.roundRect(x - w * 0.36, y - h * 0.18, w * 0.72, h * 0.26, h * 0.1);
    c.fill();

    // outline
    c.strokeStyle = p.jarEdge;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x - w / 2, y, w, h, h * 0.32);
    c.stroke();

    // little heart label
    c.fillStyle = p.jarHeart;
    heartPath(c, x, y + h * 0.56, w * 0.3);
    c.fill();

    // shine
    c.strokeStyle = p.jarShine;
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - w * 0.32, y + h * 0.32);
    c.quadraticCurveTo(x - w * 0.37, y + h * 0.5, x - w * 0.29, y + h * 0.68);
    c.stroke();
}

function drawCatcher() {
    if (!ctx) return;
    const c = catcher;
    const w = c.width;
    const h = c.height;
    const p = palette();
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    if (c.shake > 0 && !reducedMotion()) {
        ctx.translate((Math.random() - 0.5) * c.shake * 26, (Math.random() - 0.5) * c.shake * 18);
    }

    // sky
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, p.top);
    grad.addColorStop(1, p.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // soft hills at the bottom
    ctx.fillStyle = p.hill;
    ctx.beginPath();
    ctx.ellipse(w * 0.18, h + 34, w * 0.6, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.hill2;
    ctx.beginPath();
    ctx.ellipse(w * 0.88, h + 42, w * 0.62, 100, 0, 0, Math.PI * 2);
    ctx.fill();

    // items
    for (const item of c.items) {
        const x = item.drawX;
        const y = item.y;
        const r = item.r;
        ctx.save();
        if (item.type === 'heart') {
            ctx.shadowColor = 'rgba(233,169,198,0.5)';
            ctx.shadowBlur = 10;
            ctx.fillStyle = p.heart;
            heartPath(ctx, x, y, r * 2.15);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = p.heartShine;
            ctx.beginPath();
            ctx.ellipse(x - r * 0.34, y - r * 0.34, r * 0.2, r * 0.13, -0.6, 0, Math.PI * 2);
            ctx.fill();
        } else if (item.type === 'gold') {
            ctx.shadowColor = 'rgba(255,184,77,0.75)';
            ctx.shadowBlur = 18;
            ctx.fillStyle = p.gold;
            heartPath(ctx, x, y, r * 2.25);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = p.goldEdge;
            ctx.lineWidth = 2;
            heartPath(ctx, x, y, r * 2.25);
            ctx.stroke();
            ctx.fillStyle = p.goldEdge;
            ctx.beginPath();
            ctx.ellipse(x - r * 0.36, y - r * 0.36, r * 0.2, r * 0.13, -0.6, 0, Math.PI * 2);
            ctx.fill();
        } else if (item.type === 'star') {
            ctx.shadowColor = 'rgba(255,201,120,0.65)';
            ctx.shadowBlur = 12;
            ctx.fillStyle = p.star;
            starPath(ctx, x, y, r * 1.25);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = p.starEdge;
            ctx.lineWidth = 1.5;
            starPath(ctx, x, y, r * 1.25);
            ctx.stroke();
        } else {
            drawCloud(ctx, x, y, r, p);
        }
        ctx.restore();
    }

    // jar
    drawJar(ctx, p);

    // particles
    for (const pt of c.particles) {
        const alpha = clamp(pt.life / pt.max, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        if (pt.kind === 'heart') {
            heartPath(ctx, pt.x, pt.y, pt.size * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.globalAlpha = 1;

    // floating +1 / -2
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 17px Quicksand, sans-serif';
    for (const fl of c.floats) {
        const alpha = clamp(fl.life / fl.max, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y - (1 - alpha) * 14);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
}

function endCatcher() {
    const c = catcher;
    if (!c.running) return;
    c.running = false;
    if (state.catcherLoopId) {
        cancelAnimationFrame(state.catcherLoopId);
        state.catcherLoopId = null;
    }
    drawCatcher();
    updateComboBadge();
    setTimeText();

    let emoji = '💗';
    let title = 'they\'re all yours';
    let sub = `${c.score} points. the jar is still full ♡`;
    if (c.score >= 55) {
        emoji = '💘';
        title = 'heart full ♡';
        sub = `${c.score} points. i'm keeping every single one.`;
    } else if (c.score >= 30) {
        emoji = '💖';
        title = 'look at you go';
        sub = `${c.score} points — my heart is in good hands ♡`;
    } else if (c.score >= 12) {
        emoji = '💕';
        title = 'so many hearts';
        sub = `${c.score} points. one more round? ♡`;
    }
    $('catcher-overlay-emoji').textContent = emoji;
    $('catcher-overlay-title').textContent = title;
    $('catcher-overlay-sub').textContent = sub;
    $('catcher-overlay').classList.add('active');
    if (c.score >= 30) sfxNotes([660, 880, 1100], { dur: 0.16, gain: 0.055, gap: 0.09 });
    else sfxNotes([523, 659], { dur: 0.16, gain: 0.05, gap: 0.1 });
    vibrate([12, 40, 22]);
}

function catcherLoop(ts) {
    const c = catcher;
    if (!c.running) return;
    if (!c.lastTs) c.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - c.lastTs) / 1000));
    c.lastTs = ts;
    updateCatcher(dt);
    drawCatcher();
    if (c.timeLeft <= 0) {
        endCatcher();
        return;
    }
    state.catcherLoopId = requestAnimationFrame(catcherLoop);
}

export function resizeCatcher() {
    if (!canvas || !ctx) return;
    const wrap = canvas.parentElement;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, Math.round(rect.width || 320));
    const h = Math.max(240, Math.round(rect.height || 360));

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const c = catcher;
    const hadSize = c.width > 0 && c.height > 0;
    const rel = hadSize ? c.player.x / c.width : 0.5;
    const relTarget = hadSize ? c.player.targetX / c.width : 0.5;
    c.width = w;
    c.height = h;
    c.dpr = dpr;
    const pw = Math.round(Math.max(54, Math.min(84, w * 0.2)));
    c.player.w = pw;
    c.player.h = Math.round(pw * 0.72);
    c.player.y = h - c.player.h - 18;
    const half = pw / 2;
    c.player.x = clamp(rel * w, half, w - half);
    c.player.targetX = clamp(relTarget * w, half, w - half);
}

export function startCatcher() {
    stopCatcher();
    catcher.best = Number(getStore('catcherBest', 0)) || 0;
    resizeCatcher();
    const c = catcher;
    c.score = 0;
    c.elapsed = 0;
    c.timeLeft = ROUND_SECONDS;
    c.combo = 0;
    c.items = [];
    c.particles = [];
    c.floats = [];
    c.spawnTimer = 0.4;
    c.lastTs = 0;
    c.shake = 0;
    c.keys.clear();
    c.player.x = c.width / 2;
    c.player.targetX = c.width / 2;
    lastTimeText = '';
    setTimeText();
    $('catcher-score-display').textContent = '0';
    $('catcher-high-display').textContent = '🏆 ' + c.best;
    $('catcher-overlay').classList.remove('active');
    updateComboBadge();
    c.running = true;
    drawCatcher();
    state.catcherLoopId = requestAnimationFrame(catcherLoop);
}

export function stopCatcher() {
    const c = catcher;
    c.running = false;
    c.keys.clear();
    if (state.catcherLoopId) {
        cancelAnimationFrame(state.catcherLoopId);
        state.catcherLoopId = null;
    }
    $('catcher-overlay')?.classList.remove('active');
    $('catcher-time-display')?.classList.remove('low');
    $('catcher-combo')?.classList.remove('on');
}

export function setupCatcher() {
    canvas = $('catcher-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const pointAt = (e) => {
        if (state.currentScreen !== 'catcher' || !catcher.running) return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const x = ((e.clientX - rect.left) / rect.width) * catcher.width;
        const half = catcher.player.w / 2;
        catcher.player.targetX = clamp(x, half, catcher.width - half);
    };
    canvas.addEventListener('pointerdown', (e) => {
        pointAt(e);
        if (state.currentScreen === 'catcher' && e.pointerType !== 'mouse') e.preventDefault();
    });
    canvas.addEventListener('pointermove', pointAt);
    canvas.addEventListener('touchmove', (e) => {
        if (state.currentScreen === 'catcher') e.preventDefault();
    }, { passive: false });

    const steeringKeys = new Set(['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D']);
    document.addEventListener('keydown', (e) => {
        if (state.currentScreen !== 'catcher' || !steeringKeys.has(e.key)) return;
        e.preventDefault();
        catcher.keys.add(e.key);
    });
    document.addEventListener('keyup', (e) => {
        catcher.keys.delete(e.key);
    });
    window.addEventListener('blur', () => catcher.keys.clear());

    $('catcher-retry-btn')?.addEventListener('click', () => startCatcher());
    $('catcher-back-btn')?.addEventListener('click', () => {
        stopCatcher();
        showScreen('home');
    });
}
