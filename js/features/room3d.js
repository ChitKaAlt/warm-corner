// Main room — pastel clay diorama (Three.js, lazy-loaded on demand).
// 2D SVG stays the default; this only runs when the visitor flips the site to 3D.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

let initPromise = null;
let instance = null;

function heartShape(size) {
    const s = size;
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.52 * s);
    shape.bezierCurveTo(-0.55 * s, 0.02 * s, -0.98 * s, 0.46 * s, -0.5 * s, 0.78 * s);
    shape.bezierCurveTo(-0.2 * s, 0.98 * s, 0, 0.74 * s, 0, 0.54 * s);
    shape.bezierCurveTo(0, 0.74 * s, 0.2 * s, 0.98 * s, 0.5 * s, 0.78 * s);
    shape.bezierCurveTo(0.98 * s, 0.46 * s, 0.55 * s, 0.02 * s, 0, -0.52 * s);
    return shape;
}

function heartGeometry(size, depth, bevel) {
    const geo = new THREE.ExtrudeGeometry(heartShape(size), {
        depth,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 14,
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
}

export function initRoom3D() {
    if (instance) return Promise.resolve(instance);
    if (!initPromise) {
        initPromise = buildRoom3D().then((api) => {
            instance = api;
            return api;
        }).catch(() => null);
    }
    return initPromise;
}

async function buildRoom3D() {
    const wrap = document.getElementById('room-scene');
    const canvas = document.getElementById('room-canvas');
    if (!wrap || !canvas) return null;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
        return null;
    }
    if (!renderer || !renderer.getContext()) return null;
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-256, 256, 302.5, -302.5, 1, 2400);

    let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const themed = [];
    let active = false;

    const std = (color, opts = {}) => new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.86,
        metalness: 0,
        ...opts,
    });
    const rbox = (w, h, d, r, color, opts = {}) => {
        const radius = Math.max(0.02, Math.min(r, Math.min(w, h, d) / 2 - 0.02));
        const geo = new RoundedBoxGeometry(w, h, d, opts.segments || 3, radius);
        const mesh = new THREE.Mesh(geo, opts.material || std(color, opts.mat || {}));
        mesh.castShadow = opts.cast !== false;
        mesh.receiveShadow = opts.receive !== false;
        return mesh;
    };
    const place = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => {
        mesh.position.set(x, y, z);
        mesh.rotation.set(rx, ry, rz);
        return mesh;
    };
    const add = (parent, mesh, x, y, z, rx = 0, ry = 0, rz = 0) => {
        place(mesh, x, y, z, rx, ry, rz);
        parent.add(mesh);
        return mesh;
    };

    // ── textures ──────────────────────────────────────────────────
    function makeTex(w, h, draw) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        draw(ctx, w, h);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
        return { canvas: c, ctx, tex, draw, w, h };
    }

    const wallTex = makeTex(512, 400, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#3b2e54');
            g.addColorStop(1, '#241d34');
        } else {
            g.addColorStop(0, '#f4dcf4');
            g.addColorStop(1, '#e7c8ee');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        const warm = ctx.createRadialGradient(w * 0.88, h * 0.62, 0, w * 0.88, h * 0.62, w * 0.5);
        warm.addColorStop(0, dark ? 'rgba(255,217,160,0.24)' : 'rgba(255,223,178,0.5)');
        warm.addColorStop(1, 'rgba(255,227,184,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);

        const cool = ctx.createRadialGradient(w * 0.28, h * 0.34, 0, w * 0.28, h * 0.34, w * 0.42);
        cool.addColorStop(0, dark ? 'rgba(120,170,210,0.18)' : 'rgba(197,226,248,0.36)');
        cool.addColorStop(1, 'rgba(205,231,247,0)');
        ctx.fillStyle = cool;
        ctx.fillRect(0, 0, w, h);

        // tiny wall dots
        ctx.fillStyle = dark ? 'rgba(201,169,232,0.17)' : 'rgba(176,143,204,0.17)';
        for (let y = 18; y < h; y += 36) {
            for (let x = 18; x < w; x += 42) {
                const ox = (Math.round(y / 36) % 2) ? 21 : 0;
                ctx.beginPath();
                ctx.arc(x + ox, y, 1.4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // soft ceiling band
        const top = ctx.createLinearGradient(0, 0, 0, 42);
        top.addColorStop(0, dark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.35)');
        top.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, w, 42);
    });

    const floorTex = makeTex(512, 512, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#3a2f4d');
            g.addColorStop(1, '#251e36');
        } else {
            g.addColorStop(0, '#e4cdee');
            g.addColorStop(1, '#d2b4e2');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = dark ? 'rgba(155,123,184,0.22)' : 'rgba(180,153,204,0.46)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 16; i += 1) {
            const y = (h * i) / 16;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y + Math.sin(i * 1.4) * 1.4);
            ctx.stroke();
        }
        ctx.lineWidth = 1.5;
        for (let row = 0; row < 16; row += 1) {
            const y0 = (h * row) / 16;
            const y1 = (h * (row + 1)) / 16;
            for (let k = 0; k < 4; k += 1) {
                const x = ((row * 113 + k * 172) % (w - 50)) + 24;
                ctx.beginPath();
                ctx.moveTo(x, y0 + 2);
                ctx.lineTo(x + ((k % 2) ? 5 : -5), y1 - 2);
                ctx.stroke();
            }
        }
        // gentle warm light near the lamp side
        const warm = ctx.createRadialGradient(w * 0.86, h * 0.42, 0, w * 0.86, h * 0.42, w * 0.42);
        warm.addColorStop(0, dark ? 'rgba(255,200,140,0.2)' : 'rgba(255,227,186,0.4)');
        warm.addColorStop(1, 'rgba(255,227,184,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);
        // darker under back wall
        const sh = ctx.createLinearGradient(0, 0, 0, h * 0.14);
        sh.addColorStop(0, dark ? 'rgba(0,0,0,0.4)' : 'rgba(78,59,92,0.15)');
        sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, w, h * 0.16);
    });

    const rugTex = makeTex(512, 260, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const dark = theme === 'dark';
        const cx = w / 2;
        const cy = h / 2;
        const rx = w * 0.42;
        const ry = h * 0.4;

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            grad.addColorStop(0, '#c67e9f');
            grad.addColorStop(1, '#a96588');
        } else {
            grad.addColorStop(0, '#ffbfd9');
            grad.addColorStop(1, '#f193bf');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(201,169,232,0.55)' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.9, ry * 0.84, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = dark ? 'rgba(243,236,255,0.35)' : 'rgba(255,255,255,0.62)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 12]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.8, ry * 0.74, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.62, ry * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = dark ? 'rgba(201,169,232,0.72)' : 'rgba(183,118,163,0.55)';
        for (const [hx, hy, s] of [[-0.32, 0.06, 7], [0.3, -0.05, 6], [0.02, 0.28, 5]]) {
            const x = cx + rx * hx;
            const y = cy + ry * hy;
            const k = s;
            ctx.beginPath();
            ctx.moveTo(x, y + k * 0.55);
            ctx.bezierCurveTo(x - k * 1.1, y - k * 0.1, x - k * 0.45, y - k * 0.9, x, y - k * 0.3);
            ctx.bezierCurveTo(x + k * 0.45, y - k * 0.9, x + k * 1.1, y - k * 0.1, x, y + k * 0.55);
            ctx.fill();
        }
    });

    const blanketTex = makeTex(256, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#ffc7de');
        g.addColorStop(1, '#f29fc5');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,249,254,0.35)';
        ctx.lineWidth = 2;
        for (let y = -10; y < h + 10; y += 16) {
            ctx.beginPath();
            for (let x = 0; x <= w; x += 16) {
                const yy = y + ((x / 16) % 2 ? 5 : -5);
                if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
        ctx.lineCap = 'round';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(255,249,254,0.82)';
        for (const y of [h * 0.2, h * 0.5, h * 0.8]) {
            ctx.beginPath();
            for (let x = 0; x <= w; x += 8) {
                const yy = y + Math.sin(x / 18) * 6;
                if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
    });

    const corkTex = makeTex(256, 190, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#4d3c5f' : '#cbb3de';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? 'rgba(201,169,232,0.3)' : 'rgba(167,140,184,0.3)';
        for (let i = 0; i < 300; i += 1) {
            const x = (i * 73) % w;
            const y = (i * 131) % h;
            ctx.beginPath();
            ctx.arc(x, y, (i % 3) * 0.5 + 0.8, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    const softCalTex = makeTex(220, 198, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#43355e' : '#fffdfb';
        ctx.fillRect(113, 0, w, h);
        ctx.fillStyle = '#fffdfb';
        if (dark) ctx.fillStyle = '#43355e';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#b5688a' : '#f4b0cd';
        ctx.fillRect(0, 0, w, 46);
        ctx.fillStyle = dark ? 'rgba(233,223,255,0.3)' : 'rgba(255,255,255,0.42)';
        ctx.fillRect(5, 4, w - 10, 9);
        ctx.fillStyle = dark ? '#c9a9e8' : '#5a446a';
        for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.arc(34 + i * 50, 14, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        ctx.font = '700 30px Quicksand, sans-serif';
        ctx.fillText('ROSE', w / 2, 82);
        const dots = [[46, 108], [86, 108], [124, 108], [166, 108], [46, 138], [86, 138], [124, 138], [166, 138]];
        dots.forEach(([x, y], i) => {
            ctx.fillStyle = (i === 1 || i === 6) ? '#efb0cd' : (dark ? '#7a5fa6' : '#dccbf4');
            ctx.beginPath();
            ctx.arc(x, y, 7, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        const hx = 110;
        const hy = 166;
        const s = 10;
        ctx.beginPath();
        ctx.moveTo(hx, hy + s * 0.55);
        ctx.bezierCurveTo(hx - s * 1.1, hy - s * 0.1, hx - s * 0.45, hy - s * 0.9, hx, hy - s * 0.3);
        ctx.bezierCurveTo(hx + s * 0.45, hy - s * 0.9, hx + s * 1.1, hy - s * 0.1, hx, hy + s * 0.55);
        ctx.fill();
    });

    const wallCalTex = makeTex(200, 226, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#43355e' : '#fffdfb';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#b5688a' : '#f4b0cd';
        ctx.fillRect(0, 0, w, 46);
        ctx.fillStyle = dark ? '#c9a9e8' : '#5a446a';
        for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.arc(34 + i * 44, 17, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#c9a9e8' : '#5a446a';
        ctx.font = '700 22px Quicksand, sans-serif';
        ctx.fillText('DEC', w / 2, 84);
        ctx.font = '700 64px Quicksand, sans-serif';
        ctx.fillStyle = dark ? '#e9dfff' : '#9b7bb8';
        ctx.fillText('19', w / 2, 152);
        ctx.strokeStyle = dark ? '#c9a9e8' : '#9b7bb8';
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(w / 2, 128, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        const hx = w / 2;
        const hy = 182;
        const s = 11;
        ctx.beginPath();
        ctx.moveTo(hx, hy + s * 0.55);
        ctx.bezierCurveTo(hx - s * 1.1, hy - s * 0.1, hx - s * 0.45, hy - s * 0.9, hx, hy - s * 0.3);
        ctx.bezierCurveTo(hx + s * 0.45, hy - s * 0.9, hx + s * 1.1, hy - s * 0.1, hx, hy + s * 0.55);
        ctx.fill();
        ctx.fillStyle = '#ffe9bd';
        for (const [sx, sy, sz] of [[34, 110, 8], [168, 126, 7]]) {
            ctx.beginPath();
            ctx.moveTo(sx, sy - sz);
            ctx.quadraticCurveTo(sx + sz * 0.2, sy - sz * 0.2, sx + sz, sy);
            ctx.quadraticCurveTo(sx + sz * 0.2, sy + sz * 0.2, sx, sy + sz);
            ctx.quadraticCurveTo(sx - sz * 0.2, sy + sz * 0.2, sx - sz, sy);
            ctx.quadraticCurveTo(sx - sz * 0.2, sy - sz * 0.2, sx, sy - sz);
            ctx.fill();
        }
    });

    const mirrorTex = makeTex(160, 190, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, w, h);
        if (dark) {
            g.addColorStop(0, '#7c9cc4');
            g.addColorStop(1, '#536a94');
        } else {
            g.addColorStop(0, '#eef9fe');
            g.addColorStop(1, '#d3eaf8');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = dark ? 'rgba(233,223,255,0.5)' : 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.25, h * 0.36);
        ctx.lineTo(w * 0.66, h * 0.14);
        ctx.moveTo(w * 0.4, h * 0.46);
        ctx.lineTo(w * 0.58, h * 0.36);
        ctx.stroke();
        ctx.strokeStyle = dark ? 'rgba(233,223,255,0.22)' : 'rgba(242,184,207,0.5)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(w * 0.28, h * 0.78);
        ctx.quadraticCurveTo(w * 0.55, h * 0.88, w * 0.8, h * 0.7);
        ctx.stroke();
    });

    const tvTex = makeTex(220, 140, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#2c4f70');
            g.addColorStop(1, '#5d4a86');
        } else {
            g.addColorStop(0, '#c3e4f8');
            g.addColorStop(1, '#ffd9b0');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#ffe2a8' : '#ffe5bd';
        ctx.beginPath();
        ctx.arc(w * 0.72, h * 0.3, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dark ? '#3f6a5e' : '#b7d2c0';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.8);
        ctx.quadraticCurveTo(w * 0.3, h * 0.55, w * 0.6, h * 0.8);
        ctx.quadraticCurveTo(w * 0.8, h * 0.68, w, h * 0.8);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        const hx = w * 0.42;
        const hy = h * 0.42;
        const s = 11;
        ctx.beginPath();
        ctx.moveTo(hx, hy + s * 0.55);
        ctx.bezierCurveTo(hx - s * 1.1, hy - s * 0.1, hx - s * 0.45, hy - s * 0.9, hx, hy - s * 0.3);
        ctx.bezierCurveTo(hx + s * 0.45, hy - s * 0.9, hx + s * 1.1, hy - s * 0.1, hx, hy + s * 0.55);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(66, 0);
        ctx.lineTo(18, h);
        ctx.lineTo(0, h);
        ctx.fill();
    });

    const newspaperTex = makeTex(260, 170, (ctx, w, h) => {
        ctx.fillStyle = '#fffdfb';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#4e3b5c';
        ctx.textAlign = 'center';
        ctx.font = '800 25px "Playfair Display", Georgia, serif';
        ctx.fillText('THE KHUSHI TIMES', w / 2, 32);
        ctx.fillRect(12, 40, w - 24, 3);
        ctx.fillRect(12, 46, w - 24, 1.4);
        ctx.font = '700 9px Quicksand, sans-serif';
        ctx.fillStyle = '#7a648c';
        ctx.fillText('A VERY SERIOUS PUBLICATION', w / 2, 58);
        ctx.fillStyle = '#4e3b5c';
        ctx.font = '700 16px "Playfair Display", Georgia, serif';
        ctx.fillText('YOU, AS USUAL', w / 2, 82);
        ctx.fillStyle = '#9b7bb8';
        for (let i = 0; i < 6; i += 1) {
            ctx.fillRect(16 + (i % 2) * 126, 96 + Math.floor(i / 2) * 18, 104, 4);
            ctx.fillRect(16 + (i % 2) * 126, 104 + Math.floor(i / 2) * 18, 86, 3);
        }
        ctx.fillStyle = '#f2b8cf';
        ctx.fillRect(16, 150, 44, 3);
    });

    const stickyState = { canvas: null, ctx: null, tex: null };
    stickyState.canvas = document.createElement('canvas');
    stickyState.canvas.width = 256;
    stickyState.canvas.height = 234;
    stickyState.ctx = stickyState.canvas.getContext('2d');
    stickyState.tex = new THREE.CanvasTexture(stickyState.canvas);
    stickyState.tex.colorSpace = THREE.SRGBColorSpace;

    function drawSticky(text) {
        const ctx = stickyState.ctx;
        const w = stickyState.canvas.width;
        const h = stickyState.canvas.height;
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#20303f' : '#dceffa';
        ctx.fillRect(0, 0, w, h);
        const sh = ctx.createLinearGradient(0, 0, w, h);
        sh.addColorStop(0, 'rgba(255,255,255,0.38)');
        sh.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? 'rgba(243,236,255,0.92)' : '#4e3b5c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const maxWidth = w - 40;
        let fontSize = 42;
        let lines = [];
        const words = String(text || 'i am lucky to have you ♡').split(/\s+/);
        for (let tries = 0; tries < 5; tries += 1) {
            ctx.font = `600 ${fontSize}px Caveat, cursive`;
            lines = [];
            let line = '';
            for (const word of words) {
                const test = line ? `${line} ${word}` : word;
                if (ctx.measureText(test).width > maxWidth && line) {
                    lines.push(line);
                    line = word;
                } else {
                    line = test;
                }
            }
            if (line) lines.push(line);
            if (lines.length <= 3) break;
            fontSize -= 4;
        }
        const lineHeight = fontSize * 1.08;
        const startY = h / 2 - ((lines.length - 1) * lineHeight) / 2 + 2;
        lines.forEach((ln, i) => ctx.fillText(ln, w / 2, startY + i * lineHeight));
        stickyState.tex.needsUpdate = true;
    }

    function drawCalendars() {
        softCalTex.draw(softCalTex.ctx, softCalTex.w, softCalTex.h);
        wallCalTex.draw(wallCalTex.ctx, wallCalTex.w, wallCalTex.h);
        softCalTex.tex.needsUpdate = true;
        wallCalTex.tex.needsUpdate = true;
    }

    // ── animated window sky ───────────────────────────────────────
    const skyC = document.createElement('canvas');
    skyC.width = 250;
    skyC.height = 220;
    const skyCtx = skyC.getContext('2d');
    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const stars = Array.from({ length: 12 }, () => ({
        x: 14 + Math.random() * 222,
        y: 8 + Math.random() * 104,
        r: 0.9 + Math.random() * 1.5,
        ph: Math.random() * Math.PI * 2,
    }));
    let skyTime = 0;

    function drawSky(dt, animate = true) {
        if (animate) skyTime += dt;
        const ctx = skyCtx;
        const w = skyC.width;
        const h = skyC.height;
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#22405f');
            g.addColorStop(0.62, '#3b4a74');
            g.addColorStop(1, '#6a4a7c');
        } else {
            g.addColorStop(0, '#bce2f7');
            g.addColorStop(0.6, '#ffdcb3');
            g.addColorStop(1, '#ffe8c8');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const mx = 182;
        const my = 50;
        if (dark) {
            const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 56);
            glow.addColorStop(0, 'rgba(255,225,170,0.5)');
            glow.addColorStop(1, 'rgba(255,225,170,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#ffe2a8';
            ctx.beginPath();
            ctx.arc(mx, my, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#254463';
            ctx.beginPath();
            ctx.arc(mx + 11, my - 8, 21, 0, Math.PI * 2);
            ctx.fill();
            for (const s of stars) {
                ctx.globalAlpha = animate ? 0.68 + Math.sin(skyTime * 1.2 + s.ph) * 0.3 : 0.85;
                ctx.fillStyle = '#fff1c4';
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.fillStyle = 'rgba(220,225,255,0.15)';
            ctx.beginPath();
            ctx.ellipse(64 + Math.sin(skyTime * 0.2) * 8, 84, 40, 12, 0, 0, Math.PI * 2);
            ctx.ellipse(90 + Math.sin(skyTime * 0.2) * 8, 78, 25, 10, 0, 0, Math.PI * 2);
            ctx.fill();
        } else {
            const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 66);
            glow.addColorStop(0, 'rgba(255,232,185,0.88)');
            glow.addColorStop(1, 'rgba(255,232,185,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#fff0cf';
            ctx.beginPath();
            ctx.arc(mx, my, 24, 0, Math.PI * 2);
            ctx.fill();
            const drift = animate ? Math.sin(skyTime * 0.25) * 9 : 0;
            ctx.fillStyle = 'rgba(255,255,255,0.94)';
            ctx.beginPath();
            ctx.ellipse(66 + drift, 76, 34, 13, 0, 0, Math.PI * 2);
            ctx.ellipse(92 + drift, 68, 24, 13, 0, 0, Math.PI * 2);
            ctx.ellipse(44 + drift, 82, 20, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.beginPath();
            ctx.ellipse(156 - drift * 0.6, 102, 24, 8, 0, 0, Math.PI * 2);
            ctx.ellipse(172 - drift * 0.6, 98, 16, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(78,59,92,0.4)';
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(80, 102);
            ctx.quadraticCurveTo(86, 96, 92, 102);
            ctx.quadraticCurveTo(98, 96, 104, 102);
            ctx.moveTo(112, 92);
            ctx.quadraticCurveTo(116, 88, 120, 92);
            ctx.quadraticCurveTo(124, 88, 128, 92);
            ctx.stroke();
        }
        ctx.fillStyle = dark ? '#3f6a5e' : '#b7d2c0';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.84);
        ctx.quadraticCurveTo(w * 0.22, h * 0.7, w * 0.48, h * 0.84);
        ctx.quadraticCurveTo(w * 0.72, h * 0.72, w * 0.86, h * 0.84);
        ctx.lineTo(w, h * 0.81);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.fillStyle = dark ? '#2f5548' : '#9cbfa8';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.9);
        ctx.quadraticCurveTo(w * 0.35, h * 0.83, w * 0.62, h * 0.91);
        ctx.quadraticCurveTo(w * 0.82, h * 0.86, w, h * 0.91);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.strokeStyle = dark ? '#1e3a32' : '#7e9f8b';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(206, h * 0.9);
        ctx.lineTo(206, h * 0.75);
        ctx.moveTo(206, h * 0.82);
        ctx.lineTo(195, h * 0.73);
        ctx.moveTo(206, h * 0.85);
        ctx.lineTo(217, h * 0.75);
        ctx.stroke();
        ctx.fillStyle = dark ? 'rgba(233,223,255,0.16)' : 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(78, 0);
        ctx.lineTo(24, h * 0.78);
        ctx.lineTo(0, h * 0.58);
        ctx.fill();
        skyTex.needsUpdate = true;
    }

    const glowTex = makeTex(128, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(255,236,190,1)');
        g.addColorStop(0.35, 'rgba(255,220,160,0.45)');
        g.addColorStop(1, 'rgba(255,220,160,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    });
    const dotTex = makeTex(64, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    });

    // ── room shell ────────────────────────────────────────────────
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex.tex, roughness: 1, metalness: 0 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(700, 620), wallMat);
    place(wall, 250, 200, -100);
    wall.receiveShadow = true;
    scene.add(wall);

    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex.tex, roughness: 0.96, metalness: 0 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(760, 1060), floorMat);
    place(floor, 250, 0, 428, -Math.PI / 2, 0, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const baseboardMat = std('#f9e9f7');
    themed.push({ mat: baseboardMat, day: '#f9e9f7', night: '#3a3050' });
    add(scene, rbox(680, 11, 6, 3, null, { material: baseboardMat }), 250, 5.5, -95.5);
    const crownMat = std('#f9e9f7');
    themed.push({ mat: crownMat, day: '#f9e9f7', night: '#403252' });
    add(scene, rbox(680, 9, 8, 3, null, { material: crownMat }), 250, 412, -95.5);

    // rug
    const rugMat = new THREE.MeshStandardMaterial({
        map: rugTex.tex,
        transparent: true,
        alphaTest: 0.4,
        roughness: 1,
        metalness: 0,
    });
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(430, 680), rugMat);
    place(rug, 256, 0.45, 225, -Math.PI / 2, 0, 0);
    rug.receiveShadow = true;
    scene.add(rug);

    // ── window (top-left of centre) ───────────────────────────────
    const windowGroup = new THREE.Group();
    scene.add(windowGroup);
    const frameMat = std('#fffafe');
    themed.push({ mat: frameMat, day: '#fffafe', night: '#d9c9ef' });
    const glassMat = new THREE.MeshBasicMaterial({ map: skyTex });
    glassMat.toneMapped = false;
    const WX = 174;
    const WY = 270;
    add(windowGroup, new THREE.Mesh(new THREE.PlaneGeometry(88, 80), glassMat), WX, WY, -96.5);
    add(windowGroup, rbox(96, 8, 8, 3, null, { material: frameMat }), WX, WY + 42, -94);
    add(windowGroup, rbox(96, 7, 8, 3, null, { material: frameMat }), WX, WY - 42, -94);
    add(windowGroup, rbox(8, 84, 8, 3, null, { material: frameMat }), WX - 48, WY, -94);
    add(windowGroup, rbox(8, 84, 8, 3, null, { material: frameMat }), WX + 48, WY, -94);
    add(windowGroup, rbox(4, 80, 4.4, 1.8, null, { material: frameMat }), WX, WY, -92.6);
    add(windowGroup, rbox(88, 4, 4.4, 1.8, null, { material: frameMat }), WX, WY, -92.6);
    add(windowGroup, rbox(112, 7, 15, 3.2, '#f1dff7'), WX, WY - 46, -88);

    const rodMat = std('#69507c');
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 128, 12), rodMat);
    add(windowGroup, rod, WX, WY + 52, -84, 0, 0, Math.PI / 2);
    add(windowGroup, new THREE.Mesh(new THREE.SphereGeometry(3.6, 14, 10), rodMat), WX - 65, WY + 52, -84);
    add(windowGroup, new THREE.Mesh(new THREE.SphereGeometry(3.6, 14, 10), rodMat), WX + 65, WY + 52, -84);

    const curtainMat = std('#f7b3d3', { roughness: 0.95 });
    themed.push({ mat: curtainMat, day: '#f7b3d3', night: '#bd7096' });
    const tieMat = std('#b092ce');
    const curtains = [];
    function makeCurtain(cx, mirror) {
        const g = new THREE.Group();
        const count = 5;
        for (let i = 0; i < count; i += 1) {
            const k = Math.abs(i - (count - 1) / 2);
            const rad = 4.7 - k * 0.6;
            const len = 76 - k * 5;
            const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len - rad * 2, 4, 12), curtainMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.position.set((i - (count - 1) / 2) * 6.2, -(len / 2) - 2, -k * 1.4);
            g.add(mesh);
        }
        const tie = new THREE.Mesh(new THREE.TorusGeometry(9.2, 1.3, 8, 18), tieMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(0, -44, 1.5);
        g.add(tie);
        g.position.set(cx, WY + 50, -82);
        g.rotation.y = mirror ? -0.12 : 0.12;
        windowGroup.add(g);
        curtains.push({ g, base: g.rotation.y, ph: Math.random() * 6 });
    }
    makeCurtain(WX - 54, false);
    makeCurtain(WX + 54, true);

    // tiny sill plant
    add(windowGroup, new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.2, 5, 12), std('#f6bdd3')), WX + 30, WY - 39, -86);
    for (const [lx, ly, s] of [[-2.2, -34, 2.4], [2, -33, 2.6], [0, -30, 2.2]]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), std('#9fcbb0'));
        leaf.scale.set(1.2, 0.9, 1);
        leaf.position.set(WX + 30 + lx, WY + ly, -86);
        windowGroup.add(leaf);
    }

    // ── door ──────────────────────────────────────────────────────
    const doorGroup = new THREE.Group();
    scene.add(doorGroup);
    const doorFrameMat = std('#cab4ee');
    themed.push({ mat: doorFrameMat, day: '#cab4ee', night: '#7a5fa6' });
    const doorPanelMat = std('#f3e6ff');
    themed.push({ mat: doorPanelMat, day: '#f3e6ff', night: '#643754' });
    const DX = 30;
    add(doorGroup, rbox(54, 136, 9, 5, null, { material: doorFrameMat }), DX, 68, -97);
    add(doorGroup, rbox(42, 122, 6, 4, null, { material: doorPanelMat }), DX, 66, -92.5);
    add(doorGroup, rbox(28, 34, 2, 2, null, { material: doorFrameMat }), DX, 94, -89.2);
    add(doorGroup, rbox(28, 44, 2, 2, null, { material: doorFrameMat }), DX, 44, -89.2);
    add(doorGroup, new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), std('#a98bcb')), DX + 15, 66, -87.6);
    const wreath = new THREE.Mesh(heartGeometry(9, 3.4, 1), std('#f6bdd3'));
    place(wreath, DX, 106, -88);
    wreath.castShadow = true;
    doorGroup.add(wreath);

    // ── clipboard ─────────────────────────────────────────────────
    const clipGroup = new THREE.Group();
    scene.add(clipGroup);
    add(clipGroup, rbox(24, 32, 3, 2.4, '#fffdfb'), 82, 206, -94, 0, 0, -0.03);
    add(clipGroup, rbox(13, 4.5, 3.6, 2, '#f6bdd3'), 82, 222, -93, 0, 0, -0.03);
    for (let i = 0; i < 3; i += 1) {
        add(clipGroup, rbox(16 - (i % 2) * 4, 1.6, 1.4, 0.7, '#cdb9e4'), 82.5, 214 - i * 8, -92.2, 0, 0, -0.03);
    }
    const clipHeart = new THREE.Mesh(heartGeometry(5.5, 1.6, 0.5), std('#f2b3cf'));
    clipHeart.position.set(82, 191, -92);
    clipGroup.add(clipHeart);

    // ── corkboard ─────────────────────────────────────────────────
    const corkGroup = new THREE.Group();
    scene.add(corkGroup);
    const CX = 312;
    add(corkGroup, rbox(98, 74, 5, 4, '#a688c7'), CX, 258, -97);
    const corkFace = new THREE.Mesh(new THREE.PlaneGeometry(86, 62), new THREE.MeshStandardMaterial({ map: corkTex.tex, roughness: 1 }));
    place(corkFace, CX, 258, -94.2);
    corkGroup.add(corkFace);
    [
        { x: CX - 24, y: 270, w: 26, h: 20, fill: '#fffdfb', rot: -0.08 },
        { x: CX + 16, y: 268, w: 30, h: 18, fill: '#fbd2e3', rot: 0.06 },
        { x: CX - 6, y: 243, w: 34, h: 17, fill: '#fff0f8', rot: -0.03 },
    ].forEach((n) => {
        add(corkGroup, rbox(n.w, n.h, 2.2, 1.6, n.fill), n.x, n.y, -92.3, 0, 0, n.rot);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), std('#a98bcb'));
        pin.position.set(n.x, n.y + n.h * 0.26, -90.7);
        corkGroup.add(pin);
    });
    const pinHeart = new THREE.Mesh(heartGeometry(7, 1.8, 0.5), std('#f6bdd3'));
    pinHeart.position.set(CX + 36, 240, -91.5);
    corkGroup.add(pinHeart);

    // ── soft calendar ─────────────────────────────────────────────
    const softCalGroup = new THREE.Group();
    scene.add(softCalGroup);
    add(softCalGroup, rbox(56, 52, 4, 4, '#fffdfb'), CX, 190, -96.5);
    const softCalFace = new THREE.Mesh(new THREE.PlaneGeometry(51, 47), new THREE.MeshStandardMaterial({ map: softCalTex.tex, roughness: 0.92 }));
    place(softCalFace, CX, 190, -94.3);
    softCalGroup.add(softCalFace);
    for (let i = 0; i < 4; i += 1) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.75, 6, 14), std('#6a5387'));
        place(ring, CX - 18 + i * 12, 216, -94, 0, 0, 0);
        softCalGroup.add(ring);
    }
    // tiny ribbon to the corkboard
    add(softCalGroup, rbox(3, 5, 2, 1, '#f6bdd3'), CX, 218.5, -93.6);

    // ── wall calendar ─────────────────────────────────────────────
    const wallCalGroup = new THREE.Group();
    scene.add(wallCalGroup);
    const CALX = 455;
    add(wallCalGroup, rbox(54, 60, 4, 4, '#fffdfb'), CALX, 300, -96);
    const wallCalFace = new THREE.Mesh(new THREE.PlaneGeometry(49, 55), new THREE.MeshStandardMaterial({ map: wallCalTex.tex, roughness: 0.92 }));
    place(wallCalFace, CALX, 300, -93.7);
    wallCalGroup.add(wallCalFace);
    for (let i = 0; i < 4; i += 1) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.75, 6, 14), std('#6a5387'));
        place(ring, CALX - 18 + i * 12, 329, -93.4, 0, 0, 0);
        wallCalGroup.add(ring);
    }

    // ── sticky note (synced with #reminder-main) ──────────────────
    const stickyMat = new THREE.MeshStandardMaterial({ map: stickyState.tex, roughness: 0.95 });
    const stickyMesh = new THREE.Mesh(new THREE.PlaneGeometry(62, 52), stickyMat);
    place(stickyMesh, 196, 196, -94, 0, 0, -0.035);
    stickyMesh.receiveShadow = true;
    scene.add(stickyMesh);
    add(scene, rbox(24, 5.5, 1.2, 0.6, '#fff5fb'), 196, 223, -92.7, 0, 0, 0.02);

    // ── little framed heart picture (upper-left wall) ─────────────
    const miniFrame = new THREE.Group();
    add(miniFrame, rbox(35, 41, 4, 3, '#fff8fd'), 36, 280, -96.5);
    add(miniFrame, rbox(27, 33, 1.4, 2, '#fde2ef'), 36, 280, -94.5);
    const miniHeart = new THREE.Mesh(heartGeometry(8, 1.4, 0.4), std('#f6a9c9'));
    place(miniHeart, 36, 281, -93.7);
    miniFrame.add(miniHeart);
    const miniDot = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), std('#ffe3b8'));
    place(miniDot, 44, 291, -93.9);
    miniFrame.add(miniDot);
    scene.add(miniFrame);

    // ── mirror ────────────────────────────────────────────────────
    const mirrorGroup = new THREE.Group();
    scene.add(mirrorGroup);
    const mirrorRing = new THREE.Mesh(new THREE.TorusGeometry(21, 3.4, 12, 36), std('#dccbf4'));
    mirrorRing.scale.set(1, 1.18, 1);
    place(mirrorRing, 447, 154, -94.5);
    mirrorRing.castShadow = true;
    mirrorGroup.add(mirrorRing);
    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(35, 42), new THREE.MeshStandardMaterial({ map: mirrorTex.tex, roughness: 0.35, metalness: 0.2 }));
    place(mirrorFace, 447, 154, -93.6);
    mirrorGroup.add(mirrorFace);
    const mirrorStar = new THREE.Mesh(new THREE.OctahedronGeometry(3, 0), std('#ffe9bd'));
    place(mirrorStar, 462, 174, -92.4, 0, 0, 0);
    mirrorGroup.add(mirrorStar);

    // ── shelf + books + reason jar ────────────────────────────────
    const shelfGroup = new THREE.Group();
    scene.add(shelfGroup);
    const SY = 219;
    add(shelfGroup, rbox(108, 6.5, 12, 3, '#f7dfcc'), 452, SY, -94);
    add(shelfGroup, rbox(4.5, 8, 9, 2, '#f7dfcc'), 408, SY - 5, -94);
    add(shelfGroup, rbox(4.5, 8, 9, 2, '#f7dfcc'), 496, SY - 5, -94);
    [
        ['#f295be', 411, 16],
        ['#97caad', 417.5, 20],
        ['#ffe0a6', 424, 13],
    ].forEach(([color, bx, bh]) => {
        add(shelfGroup, rbox(5.8, bh, 8, 1.4, color), bx, SY + 3.2 + bh / 2, -93);
    });

    const jarGroup = new THREE.Group();
    scene.add(jarGroup);
    const jarGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex.tex,
        color: 0xffe3b0,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
    }));
    jarGlow.scale.set(52, 52, 1);
    jarGlow.position.set(456, 240, -86);
    scene.add(jarGlow);
    add(jarGroup, rbox(25, 27, 14, 6, '#f6bfd9', { mat: { roughness: 0.45 } }), 456, 237, -93);
    add(jarGroup, rbox(20, 6, 11, 3, '#d9c8f3'), 456, 253.5, -93);
    [
        { x: 450.5, y: 239, rot: 0.15, color: '#fffdfb' },
        { x: 461.5, y: 236, rot: -0.1, color: '#fff0f8' },
        { x: 456, y: 228, rot: 0.05, color: '#fffdfb' },
    ].forEach((s) => {
        add(jarGroup, rbox(9, 6.5, 2, 1.2, s.color), s.x, s.y, -85.4, 0, 0, s.rot);
    });
    const jarHeart = new THREE.Mesh(heartGeometry(7, 1.5, 0.4), std('#a98bcb'));
    place(jarHeart, 456, 246, -84.8);
    jarGroup.add(jarHeart);
    const jarSpark = new THREE.Mesh(new THREE.OctahedronGeometry(2.3, 0), std('#ffe9bd'));
    place(jarSpark, 470, 251, -86);
    jarGroup.add(jarSpark);

    // trailing plant on the shelf right edge
    const leafMat1 = std('#92c7a8', { roughness: 0.9 });
    const leafMat2 = std('#7db996', { roughness: 0.9 });
    add(shelfGroup, new THREE.Mesh(new THREE.CylinderGeometry(5.4, 4.2, 7, 14), std('#f6bdd3')), 484, SY + 7, -93);
    [[-2.5, 9, 2.2], [2, 10, 2.4], [0, 12, 2.2]].forEach(([lx, ly, s], i) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), i % 2 ? leafMat1 : leafMat2);
        leaf.scale.set(1.2, 0.9, 1.1);
        leaf.position.set(484 + lx, SY + ly, -93);
        shelfGroup.add(leaf);
    });
    const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(480, SY + 5, -92),
        new THREE.Vector3(476, SY - 8, -90),
        new THREE.Vector3(478, SY - 20, -89),
        new THREE.Vector3(474, SY - 30, -88),
    ]);
    shelfGroup.add(new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 14, 0.75, 6, false), leafMat2));
    for (const [vx, vy, vz, s] of [[477, SY - 4, -90, 2.2], [475.5, SY - 14, -89, 2.0], [477, SY - 24, -88, 1.8]]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), leafMat1);
        leaf.scale.set(1.25, 0.75, 0.8);
        leaf.position.set(vx, vy, vz);
        shelfGroup.add(leaf);
    }

    // ── fairy lights high on the wall ─────────────────────────────
    const bulbMatWarm = new THREE.MeshBasicMaterial({ color: 0xffe7b2 });
    bulbMatWarm.toneMapped = false;
    const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(98, 390, -95),
        new THREE.Vector3(162, 378, -95),
        new THREE.Vector3(226, 388, -95),
        new THREE.Vector3(290, 377, -95),
        new THREE.Vector3(354, 387, -95),
        new THREE.Vector3(418, 378, -95),
        new THREE.Vector3(480, 386, -95),
        new THREE.Vector3(516, 378, -95),
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 42, 0.65, 6, false), std('#a58ac2')));
    const fairyGlowSprites = [];
    for (let i = 0; i <= 12; i += 1) {
        const p = wireCurve.getPoint(i / 12);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), bulbMatWarm);
        bulb.position.set(p.x, p.y - 3, p.z + 1);
        bulb.scale.set(1, 1.15, 1);
        scene.add(bulb);
        if (i % 2 === 0) {
            const spr = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowTex.tex,
                color: 0xffe3b0,
                blending: THREE.AdditiveBlending,
                transparent: true,
                opacity: 0.32,
                depthWrite: false,
            }));
            spr.position.set(p.x, p.y - 3, p.z + 2);
            spr.scale.set(15, 15, 1);
            scene.add(spr);
            fairyGlowSprites.push(spr);
        }
    }

    // ── window-side little extras: floor plant + pouf + slippers ──
    const plantGroup = new THREE.Group();
    add(plantGroup, new THREE.Mesh(new THREE.CylinderGeometry(8, 6.5, 12, 18), std('#f6bdd3')), 0, 6, 0);
    add(plantGroup, new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 2.2, 18), std('#fbd6e6')), 0, 12.8, 0);
    for (const [lx, ly, lz, sx, sy, sz, rz, matl] of [
        [-6, 30, 0, 6.5, 14, 2.8, 0.48, leafMat1], [2, 39, -1, 7, 16, 2.8, -0.15, leafMat2],
        [9, 31, 1, 6, 13, 2.8, -0.55, leafMat1], [0, 29, 3, 5.5, 12, 2.4, 0.05, leafMat2],
        [-9, 23, 2, 5, 9, 2.2, 0.72, leafMat2],
    ]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), matl);
        leaf.scale.set(sx, sy, sz);
        leaf.position.set(lx, ly, lz);
        leaf.rotation.z = rz;
        leaf.castShadow = true;
        plantGroup.add(leaf);
    }
    place(plantGroup, 32, 0, 58);
    scene.add(plantGroup);

    const poufMat = std('#a9cff0', { roughness: 0.95 });
    const pouf = new THREE.Mesh(new THREE.SphereGeometry(16, 26, 16), poufMat);
    pouf.scale.set(1.42, 0.62, 1.22);
    pouf.castShadow = true;
    pouf.receiveShadow = true;
    pouf.scale.set(1.5, 0.64, 1.28);
    add(scene, pouf, 298, 9.4, 68);
    const poufBtn = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10), std('#98c1e0'));
    poufBtn.scale.set(1, 0.5, 1);
    add(scene, poufBtn, 298, 20.1, 68);
    const poufSeam = new THREE.Mesh(new THREE.TorusGeometry(14.5, 0.75, 8, 32), std('#a2c9e8'));
    poufSeam.rotation.x = Math.PI / 2;
    poufSeam.scale.set(1.34, 1.24, 1);
    add(scene, poufSeam, 298, 13.6, 68);

    for (const [sx, sz, ry] of [[430, 68, 0.2], [447, 70, 0.05]]) {
        add(scene, rbox(16, 4.2, 9, 2.2, '#f6bdd3'), sx, 2.3, sz, 0, ry, 0);
        const lining = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 8), std('#fff6fc'));
        lining.scale.set(1.45, 0.3, 0.85);
        add(scene, lining, sx, 4.4, sz + 1, 0, ry, 0);
    }

    // ── TV + console (left) ───────────────────────────────────────
    const tvGroup = new THREE.Group();
    scene.add(tvGroup);
    const TX = 86;
    const TZ = 24;
    add(tvGroup, rbox(58, 16, 26, 5, '#d7b9ef'), TX, 13, TZ);
    add(tvGroup, rbox(62, 4, 28, 2, '#f1e0f7'), TX, 23, TZ);
    for (const lx of [-22, 22]) {
        for (const lz of [-8, 8]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.8, 5, 10), std('#6f5688'));
            leg.castShadow = true;
            add(tvGroup, leg, TX + lx, 2.5, TZ + lz);
        }
    }
    add(tvGroup, rbox(52, 12, 2.6, 2, '#f8e4f1'), TX, 13, TZ + 13);
    add(tvGroup, new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), std('#c5a9e0')), TX - 13, 13, TZ + 14.4);
    add(tvGroup, new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), std('#c5a9e0')), TX - 6, 13, TZ + 14.4);
    add(tvGroup, rbox(16, 5.5, 2, 2, '#f6bdd3'), TX + 15, 13, TZ + 14.2);
    // tv set
    add(tvGroup, rbox(22, 3, 9, 1.5, '#6f5688'), TX, 26, TZ);
    add(tvGroup, rbox(46, 33, 7, 4.5, '#5a466f', { mat: { roughness: 0.55 } }), TX, 44, TZ);
    const tvMat = new THREE.MeshBasicMaterial({ map: tvTex.tex });
    tvMat.toneMapped = false;
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(38, 24), tvMat);
    place(tvScreen, TX, 44, TZ + 3.9);
    tvGroup.add(tvScreen);
    add(tvGroup, new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), std('#f6bdd3')), TX + 16, 32, TZ + 3.8);
    tvGroup.scale.set(1.06, 1.12, 1.04);
    tvGroup.position.set(86 * (1 - 1.06), 0, 24 * (1 - 1.04));

    // ── sofa (centre-left) ────────────────────────────────────────
    const sofaGroup = new THREE.Group();
    scene.add(sofaGroup);
    const SX = 196;
    const SZ = 8;
    const sofaPink = std('#f39cc4');
    const sofaDeep = std('#e97aaa');
    const sofaCushion = std('#ffcfe3', { roughness: 0.95 });
    const blushMat = std('#fff8fd', { roughness: 0.96 });
    for (const lx of [-50, 50]) {
        for (const lz of [-20, 20]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.5, 7, 10), std('#6f5688'));
            leg.castShadow = true;
            add(sofaGroup, leg, SX + lx, 3.5, SZ + lz);
        }
    }
    add(sofaGroup, rbox(124, 16, 58, 8, null, { material: sofaDeep }), SX, 15, SZ);
    add(sofaGroup, rbox(57, 16, 53, 7.5, null, { material: blushMat }), SX - 29.5, 31, SZ + 1);
    add(sofaGroup, rbox(57, 16, 53, 7.5, null, { material: blushMat }), SX + 29.5, 31, SZ + 1);
    add(sofaGroup, rbox(128, 46, 16, 10, null, { material: sofaPink }), SX, 46, SZ - 22);
    add(sofaGroup, rbox(57, 26, 11, 6.5, null, { material: sofaCushion }), SX - 29.5, 47, SZ - 13);
    add(sofaGroup, rbox(57, 26, 11, 6.5, null, { material: sofaCushion }), SX + 29.5, 47, SZ - 13);
    add(sofaGroup, rbox(14, 38, 58, 7, null, { material: sofaPink }), SX - 55, 33, SZ);
    add(sofaGroup, rbox(14, 38, 58, 7, null, { material: sofaPink }), SX + 55, 33, SZ);
    add(sofaGroup, rbox(132, 9, 19, 4.5, null, { material: sofaPink }), SX, 72, SZ - 22);
    // heart pillow
    const sofaHeart = new THREE.Mesh(heartGeometry(12, 4.2, 1.1), std('#f9b6d4', { roughness: 0.95 }));
    place(sofaHeart, SX - 34, 48, SZ - 2, -0.06, 0.12, -0.08);
    sofaHeart.castShadow = true;
    sofaGroup.add(sofaHeart);
    // throw blanket on right armrest
    const throwSofa = new THREE.Group();
    add(throwSofa, rbox(16, 5.5, 34, 2.6, '#c6a9ec'), 0, 0, 0);
    add(throwSofa, rbox(16, 20, 5.5, 2.6, '#c6a9ec'), 0, -10, 15);
    place(throwSofa, SX + 55, 54, SZ + 6, 0, 0, 0);
    throwSofa.children.forEach((c) => { c.castShadow = true; });
    sofaGroup.add(throwSofa);
    sofaGroup.scale.set(1.04, 1.12, 1.02);
    sofaGroup.position.set(196 * (1 - 1.04), 0, 8 * (1 - 1.02));

    // ── record cabinet + player ───────────────────────────────────
    const recordGroup = new THREE.Group();
    scene.add(recordGroup);
    const RX = 306;
    const RZ = 0;
    add(recordGroup, rbox(64, 44, 36, 8, '#c9ade8'), RX, 29, RZ);
    add(recordGroup, rbox(70, 5.5, 42, 2.8, '#eedcf5'), RX, 53.5, RZ);
    add(recordGroup, rbox(54, 12, 2.6, 2.4, '#eedcf5'), RX, 30, RZ + 18.5);
    add(recordGroup, new THREE.Mesh(new THREE.SphereGeometry(2.5, 14, 10), std('#a98bcb')), RX, 30, RZ + 20.6);
    for (const lx of [-24, 24]) {
        for (const lz of [-11, 11]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.2, 7, 10), std('#6f5688'));
            leg.castShadow = true;
            add(recordGroup, leg, RX + lx, 3.5, RZ + lz);
        }
    }
    add(recordGroup, rbox(52, 10, 30, 3, '#5a466f', { mat: { roughness: 0.6 } }), RX, 61.5, RZ);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 2.2, 26), std('#f6bdd3', { roughness: 0.55 }));
    add(recordGroup, platter, RX - 8, 67.7, RZ);
    const label2 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.5, 20), std('#fff3fa'));
    add(recordGroup, label2, RX - 8, 68.9, RZ);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2, 8), std('#6f5688'));
    add(recordGroup, spindle, RX - 8, 69.6, RZ);
    for (const r of [7, 9.2]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.26, 6, 30), std('#de8eb2'));
        ring.rotation.x = Math.PI / 2;
        add(recordGroup, ring, RX - 8, 68.85, RZ);
    }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 18, 8), std('#f1e2fa'));
    add(recordGroup, arm, RX + 13.5, 69, RZ + 5, 0.1, -0.7, 1.1);
    add(recordGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2, 12), std('#dccbf4')), RX + 20, 67.6, RZ + 7);
    add(recordGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.2, 14), std('#f6bdd3')), RX + 20, 61.5, RZ + 15.7, Math.PI / 2, 0, 0);
    add(recordGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.2, 12), std('#dccbf4')), RX + 13, 61.5, RZ + 15.7, Math.PI / 2, 0, 0);
    recordGroup.scale.set(1.06, 1.14, 1.04);
    recordGroup.position.set(306 * (1 - 1.06), 0, 0);

    // ── bed ───────────────────────────────────────────────────────
    const bedGroup = new THREE.Group();
    scene.add(bedGroup);
    const BX = 415;
    const BZ = 4;
    const pinkMat = std('#f39cc4');
    const pinkDeepMat = std('#e97aaa');
    const creamMat = std('#fff8fd', { roughness: 0.92 });
    const pillowMat = std('#fff8fd', { roughness: 0.96 });
    const cloneRep = (texture, rx, ry) => {
        const t = texture.clone();
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        t.needsUpdate = true;
        return t;
    };
    const blanketTopMat = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 1.4, 0.72), roughness: 0.95 });
    const blanketFrontMat = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 1.4, 0.96), roughness: 0.95 });
    const blanketSideMat = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 0.42, 0.95), roughness: 0.95 });

    for (const lx of [-44, 44]) {
        for (const lz of [-26, 26]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.4, 8, 10), std('#6f5688'));
            leg.castShadow = true;
            add(bedGroup, leg, BX + lx, 4, BZ + lz);
        }
    }
    add(bedGroup, rbox(106, 14, 72, 7, null, { material: pinkDeepMat }), BX, 15, BZ);
    add(bedGroup, rbox(100, 18, 64, 8.5, null, { material: creamMat }), BX, 31, BZ);
    // headboard
    add(bedGroup, rbox(114, 50, 12, 10, null, { material: pinkMat }), BX, 47, BZ - 34);
    add(bedGroup, rbox(118, 8, 15, 4, null, { material: pinkMat }), BX, 73, BZ - 33);
    for (let i = 0; i < 4; i += 1) {
        for (let j = 0; j < 2; j += 1) {
            const btn = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), std('#fbd0e3'));
            add(bedGroup, btn, BX - 36 + i * 24, 58 - j * 18, BZ - 27.7);
        }
    }
    // pillows
    const p1 = add(bedGroup, rbox(33, 13, 24, 6.5, null, { material: pillowMat }), BX - 24, 50, BZ - 12, 0.04, 0.06, 0.03);
    const p2 = add(bedGroup, rbox(33, 13, 24, 6.5, null, { material: pillowMat }), BX + 24, 50, BZ - 12, -0.02, -0.05, -0.03);
    for (const p of [p1, p2]) {
        for (const s of [-1, 1]) {
            const btn = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), std('#eed8ec'));
            btn.position.set(s * 9, 6.6, 0);
            p.add(btn);
        }
    }
    // little heart cushion
    const heartCushion = new THREE.Mesh(heartGeometry(13, 4.6, 1.4), std('#f9b6d4', { roughness: 0.95 }));
    place(heartCushion, BX, 48, BZ - 2, -0.12, 0.08, -0.04);
    heartCushion.castShadow = true;
    bedGroup.add(heartCushion);
    // blanket
    add(bedGroup, rbox(104, 6, 56, 4.5, null, { material: blanketTopMat }), BX, 43, BZ + 13);
    add(bedGroup, rbox(104, 26, 7, 4.5, null, { material: blanketFrontMat }), BX, 28, BZ + 38.5);
    add(bedGroup, rbox(7, 24, 52, 4.5, null, { material: blanketSideMat }), BX + 50.5, 29, BZ + 11);
    add(bedGroup, rbox(105, 6, 8, 3, '#ffc9de'), BX, 46, BZ + 39.2);

    // sleepy cat
    const catData = makeCat(std);
    catData.group.scale.setScalar(0.8);
    catData.group.position.set(BX - 12, 46, BZ + 24);
    catData.group.rotation.y = -0.06;
    bedGroup.add(catData.group);
    bedGroup.scale.set(1.05, 1.14, 1.03);
    bedGroup.position.set(415 * (1 - 1.05), 0, 4 * (1 - 1.03));

    // hot water bottle — separate group so it gets its own hotspot
    const bottleGroup = new THREE.Group();
    const bottleMat = std('#f2a4c8', { roughness: 0.88 });
    const bottleBody = new THREE.Mesh(new THREE.CapsuleGeometry(7.4, 10.5, 6, 16), bottleMat);
    bottleBody.scale.z = 0.62;
    bottleBody.castShadow = true;
    bottleBody.receiveShadow = true;
    bottleGroup.add(bottleBody);
    const bottleCap = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 4, 14), std('#a98bcb'));
    bottleCap.castShadow = true;
    bottleCap.position.y = 14.8;
    bottleGroup.add(bottleCap);
    const bottleHeart = new THREE.Mesh(heartGeometry(7.5, 1.3, 0.4), std('#fff8fe'));
    bottleHeart.position.set(0, 0.5, 4.9);
    bottleGroup.add(bottleHeart);
    bottleGroup.scale.setScalar(1.15);
    place(bottleGroup, BX + 34, 67, BZ + 20);
    scene.add(bottleGroup);

    // ── coffee table + newspaper + mug ────────────────────────────
    const tableGroup = new THREE.Group();
    scene.add(tableGroup);
    const TBLX = 190;
    const TBLZ = 54;
    add(tableGroup, rbox(82, 5, 32, 3, '#e7d0f1'), TBLX, 24.5, TBLZ);
    for (const lx of [-34, 34]) {
        for (const lz of [-11, 11]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.8, 22, 10), std('#6f5688'));
            leg.castShadow = true;
            add(tableGroup, leg, TBLX + lx, 11, TBLZ + lz);
        }
    }
    // little stack of books + mug
    add(tableGroup, rbox(17, 3, 13, 1.2, '#b3d5bd'), TBLX - 27, 28.8, TBLZ + 4, 0, 0.16, 0);
    add(tableGroup, rbox(15, 2.6, 11.5, 1.2, '#f6bdd3'), TBLX - 26.5, 31.6, TBLZ + 4, 0, 0.06, 0.02);
    add(tableGroup, new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.6, 5.6, 18), std('#fff9fe')), TBLX + 27, 29.8, TBLZ + 2);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.85, 8, 14), std('#fff9fe'));
    place(handle, TBLX + 32.5, 30, TBLZ + 2, 0, Math.PI / 2, 0);
    tableGroup.add(handle);
    tableGroup.scale.set(1.06, 1.1, 1.05);
    tableGroup.position.set(190 * (1 - 1.06), 0, 54 * (1 - 1.05));

    const newspaperMat = new THREE.MeshStandardMaterial({ map: newspaperTex.tex, roughness: 0.95 });
    const newspaper = new THREE.Mesh(new THREE.PlaneGeometry(44, 27), newspaperMat);
    place(newspaper, TBLX - 2, 27.3, TBLZ + 1, -Math.PI / 2, 0, 0.07);
    newspaper.receiveShadow = true;
    scene.add(newspaper);

    // ── floor lamp ────────────────────────────────────────────────
    const lampGroup = new THREE.Group();
    scene.add(lampGroup);
    const LX = 493;
    const LZ = -20;
    add(lampGroup, new THREE.Mesh(new THREE.CylinderGeometry(10, 11.5, 4.2, 24), std('#d3bfef')), LX, 2.2, LZ);
    add(lampGroup, new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 122, 12), std('#6f5688')), LX, 65, LZ);
    const lampShadeMat = std('#ffc2d4', { roughness: 0.72, side: THREE.DoubleSide });
    themed.push({ mat: lampShadeMat, day: '#ffc2d4', night: '#e7a8c2' });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(7, 17, 22, 30, 1, true), lampShadeMat);
    shade.castShadow = false;
    add(lampGroup, shade, LX, 143, LZ);
    const shadeRim = new THREE.Mesh(new THREE.TorusGeometry(17, 1.4, 8, 34), std('#f5b2ca'));
    shadeRim.rotation.x = Math.PI / 2;
    add(lampGroup, shadeRim, LX, 132, LZ);
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff2d2 });
    add(lampGroup, new THREE.Mesh(new THREE.SphereGeometry(4.2, 14, 10), lampBulbMat), LX, 132.5, LZ);
    lampGroup.scale.set(1.04, 1.1, 1.0);
    lampGroup.position.set(493 * (1 - 1.04), 0, 0);

    const lampGlowMat = new THREE.SpriteMaterial({
        map: glowTex.tex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.42,
    });
    const lampGlow = new THREE.Sprite(lampGlowMat);
    lampGlow.scale.set(92, 92, 1);
    lampGlow.position.set(LX, 136, LZ + 8);
    scene.add(lampGlow);
    const lampConeMat = new THREE.MeshBasicMaterial({
        color: 0xffe3b4,
        transparent: true,
        opacity: 0.032,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const lampCone = new THREE.Mesh(new THREE.ConeGeometry(42, 92, 28, 1, true), lampConeMat);
    add(scene, lampCone, LX, 86, LZ, 0, 0, 0);

    // ── dust motes & mug steam ────────────────────────────────────
    function makePoints(count, size, color, opacity, area) {
        const positions = new Float32Array(count * 3);
        const seeds = [];
        for (let i = 0; i < count; i += 1) {
            const p = {
                x: area.x + (Math.random() - 0.5) * area.w,
                y: area.y + Math.random() * area.h,
                z: area.z + (Math.random() - 0.5) * area.d,
                ph: Math.random() * Math.PI * 2,
                sp: 0.5 + Math.random(),
            };
            positions[i * 3] = p.x;
            positions[i * 3 + 1] = p.y;
            positions[i * 3 + 2] = p.z;
            seeds.push(p);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            size,
            map: dotTex.tex,
            transparent: true,
            opacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            color: new THREE.Color(color),
            sizeAttenuation: true,
        });
        const pts = new THREE.Points(geo, mat);
        pts.frustumCulled = false;
        scene.add(pts);
        return { pts, seeds, area };
    }
    const dust = makePoints(24, 1.9, 0xfff0cf, 0.28, { x: 280, y: 70, z: 0, w: 300, h: 200, d: 110 });
    const steam = makePoints(8, 2.2, 0xffffff, 0.3, { x: TBLX + 27, y: 34, z: TBLZ + 2, w: 10, h: 1, d: 8 });

    // ── lights ────────────────────────────────────────────────────
    const hemi = new THREE.HemisphereLight(0xfff4fb, 0xc4addf, 1.30);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xfff2fb, 0.46);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xdcefff, 1.38);
    keyLight.position.set(-120, 340, 320);
    keyLight.target.position.set(260, 90, -10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -310;
    keyLight.shadow.camera.right = 310;
    keyLight.shadow.camera.top = 330;
    keyLight.shadow.camera.bottom = -240;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 900;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.04;
    keyLight.shadow.radius = 5;
    scene.add(keyLight, keyLight.target);

    const lampLight = new THREE.PointLight(0xffd9a6, 10500, 0, 2);
    lampLight.position.set(LX, 132, LZ + 8);
    lampLight.castShadow = false;
    scene.add(lampLight);

    const fillLight = new THREE.DirectionalLight(0xffe9f4, 0.56);
    fillLight.position.set(440, 230, 330);
    fillLight.target.position.set(260, 100, 0);
    scene.add(fillLight, fillLight.target);

    // ── camera ────────────────────────────────────────────────────
    const target = new THREE.Vector3(256, 170, -12);
    function updateCamera(yaw = 0.045, pitch = 0.185) {
        const dist = 800;
        camera.position.set(
            target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
            target.y + Math.sin(pitch) * dist,
            target.z + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        camera.lookAt(target);
        camera.updateMatrixWorld();
    }
    updateCamera();

    // ── cat helper ────────────────────────────────────────────────
    function makeCat(matFn) {
        const group = new THREE.Group();
        const catMat = matFn('#a98ad4', { roughness: 0.9 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(11.5, 20, 14), catMat);
        body.scale.set(1.38, 0.82, 1);
        body.position.set(0, 8.5, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const backHi = new THREE.Mesh(new THREE.SphereGeometry(8.4, 14, 10), matFn('#c5afdf', { roughness: 0.8 }));
        backHi.scale.set(1.2, 0.5, 0.8);
        backHi.position.set(1, 14.2, -1.5);
        group.add(backHi);

        const head = new THREE.Group();
        const headMesh = new THREE.Mesh(new THREE.SphereGeometry(7.6, 18, 14), catMat);
        headMesh.castShadow = true;
        head.add(headMesh);
        for (const s of [-1, 1]) {
            const ear = new THREE.Mesh(new THREE.ConeGeometry(3.5, 7.5, 12), catMat);
            ear.position.set(s * 4.4, 6.8, 0.2);
            ear.rotation.z = -s * 0.28;
            ear.castShadow = true;
            head.add(ear);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(2, 4.6, 10), matFn('#f7a8c6'));
            inner.position.set(s * 4.2, 6.5, 1.1);
            inner.rotation.z = -s * 0.28;
            head.add(inner);
            const eye = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.52, 6, 12, Math.PI), matFn('#5b4874'));
            eye.position.set(s * 2.9, 1.2, 6.9);
            eye.rotation.z = Math.PI;
            eye.rotation.x = -0.1;
            head.add(eye);
            const blush = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), matFn('#f7acc6', { roughness: 0.9 }));
            blush.scale.set(1.25, 0.65, 0.3);
            blush.position.set(s * 4.7, -1.3, 5.6);
            head.add(blush);
            for (const dy of [-0.8, 0.9]) {
                const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 8, 5), new THREE.MeshBasicMaterial({ color: 0xf8ecff }));
                whisker.position.set(s * 8.6, -1.7 + dy, 4.8);
                whisker.rotation.z = Math.PI / 2 + s * (dy * 0.18);
                whisker.rotation.y = -s * 0.3;
                head.add(whisker);
            }
        }
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 10), matFn('#e2d3f4'));
        muzzle.scale.set(1.15, 0.85, 0.7);
        muzzle.position.set(0, -2.1, 6.5);
        head.add(muzzle);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), matFn('#f4a6c4'));
        nose.scale.set(1.15, 0.85, 0.85);
        nose.position.set(0, -1.2, 8.2);
        head.add(nose);
        const smile = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.3, 6, 10, Math.PI), matFn('#72598f'));
        smile.position.set(0, -3.1, 7.5);
        head.add(smile);
        head.position.set(-9, 14, 5.5);
        head.rotation.y = -0.18;
        head.rotation.x = 0.06;
        group.add(head);

        for (const [px, pz] of [[-13, 6], [7, 12]]) {
            const paw = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), matFn('#c1a9df'));
            paw.scale.set(1.25, 0.62, 1.5);
            paw.position.set(px, 1.2, pz);
            group.add(paw);
        }
        const tailCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(12, 5, -4),
            new THREE.Vector3(19, 4, -8),
            new THREE.Vector3(24, 8, -3),
            new THREE.Vector3(22, 12, 6),
            new THREE.Vector3(16, 12, 11),
        ]);
        const tailPivot = new THREE.Group();
        const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 2.7, 8, false), catMat);
        tail.castShadow = true;
        tailPivot.add(tail);
        group.add(tailPivot);
        return { group, head, body, backHi, tailPivot };
    }

    // ── state + palette ───────────────────────────────────────────
    const state = { stickyText: '', stickyPop: 1 };

    function applyTheme(next) {
        theme = next === 'dark' ? 'dark' : 'light';
        for (const item of themed) {
            if (item.mat && item.mat.color) item.mat.color.set(theme === 'dark' ? item.night : item.day);
        }
        wallTex.draw(wallTex.ctx, wallTex.w, wallTex.h);
        floorTex.draw(floorTex.ctx, floorTex.w, floorTex.h);
        rugTex.draw(rugTex.ctx, rugTex.w, rugTex.h);
        corkTex.draw(corkTex.ctx, corkTex.w, corkTex.h);
        mirrorTex.draw(mirrorTex.ctx, mirrorTex.w, mirrorTex.h);
        tvTex.draw(tvTex.ctx, tvTex.w, tvTex.h);
        wallTex.tex.needsUpdate = true;
        floorTex.tex.needsUpdate = true;
        rugTex.tex.needsUpdate = true;
        corkTex.tex.needsUpdate = true;
        mirrorTex.tex.needsUpdate = true;
        tvTex.tex.needsUpdate = true;
        drawCalendars();
        drawSticky(state.stickyText);
        drawSky(0, false);

        if (theme === 'dark') {
            hemi.color.set(0xd2c6f6);
            hemi.groundColor.set(0x4a3a66);
            hemi.intensity = 0.72;
            ambient.intensity = 0.24;
            keyLight.color.set(0x9cc1e8);
            keyLight.intensity = 0.95;
            fillLight.intensity = 0.3;
            lampLight.intensity = 16500;
            lampGlowMat.opacity = 0.82;
            lampGlow.scale.set(108, 108, 1);
        } else {
            hemi.color.set(0xfff4fb);
            hemi.groundColor.set(0xc6b0e2);
            hemi.intensity = 1.30;
            ambient.intensity = 0.46;
            keyLight.color.set(0xdcefff);
            keyLight.intensity = 1.38;
            fillLight.intensity = 0.56;
            lampLight.intensity = 10500;
            lampGlowMat.opacity = 0.34;
            lampGlow.scale.set(88, 88, 1);
        }
    }

    // ── resize ────────────────────────────────────────────────────
    let hotspotsReady = false;
    function resize() {
        const w = wrap.clientWidth || 420;
        const h = wrap.clientHeight || 496;
        const dprCap = (window.innerWidth < 600 || w < 360) ? 1.5 : 1.6;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
        renderer.setSize(w, h, false);
        if (reduced) renderer.render(scene, camera);
    }
    resize();
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(resize).observe(wrap);
    } else {
        window.addEventListener('resize', resize);
    }

    // ── sticky note sync ──────────────────────────────────────────
    const reminderNode = document.getElementById('reminder-main');
    function syncSticky() {
        const text = reminderNode?.textContent?.trim() || 'i am lucky to have you ♡';
        if (text === state.stickyText) return;
        state.stickyText = text;
        state.stickyPop = 1;
        drawSticky(text);
        if (reduced) renderer.render(scene, camera);
    }
    syncSticky();
    if (reminderNode) {
        new MutationObserver(syncSticky).observe(reminderNode, { childList: true, characterData: true, subtree: true });
    }
    if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
            drawSticky(state.stickyText);
            drawCalendars();
            if (reduced) renderer.render(scene, camera);
        }).catch(() => {});
    }

    // ── loop ──────────────────────────────────────────────────────
    let last = performance.now();
    let elapsed = 0;
    let skyTimer = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const screenHome = document.getElementById('screen-home');

    function isHot() {
        return active && screenHome && screenHome.classList.contains('active') && !document.hidden;
    }

    function frame(now) {
        requestAnimationFrame(frame);
        if (!isHot()) {
            last = now;
            return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const softMode = document.getElementById('app')?.classList.contains('soft-mode');
        if (softMode) {
            renderer.render(scene, camera);
            return;
        }
        elapsed += dt;

        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.5);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.5);
        const sway = Math.sin(elapsed * 0.2) * 0.005;
        updateCamera(0.045 + pointer.x * 0.016 + sway, 0.185 + pointer.y * 0.011);

        skyTimer += dt;
        if (skyTimer >= 0.12) {
            drawSky(skyTimer, true);
            skyTimer = 0;
        }

        // lamp warmth
        const flicker = 1 + Math.sin(elapsed * 1.5) * 0.013 + Math.sin(elapsed * 4) * 0.007;
        lampLight.intensity = (theme === 'dark' ? 16500 : 10500) * flicker;
        lampGlowMat.opacity = (theme === 'dark' ? 0.82 : 0.34) * flicker;
        const glowScale = (theme === 'dark' ? 108 : 88) * (0.985 + 0.02 * Math.sin(elapsed * 1.1));
        lampGlow.scale.set(glowScale, glowScale, 1);
        fairyGlowSprites.forEach((spr, i) => {
            spr.material.opacity = (theme === 'dark' ? 0.46 : 0.28) * (0.78 + Math.sin(elapsed * 1.3 + i * 1.3) * 0.22);
        });

        for (const c of curtains) {
            c.g.rotation.z = Math.sin(elapsed * 0.65 + c.ph) * 0.014;
            c.g.rotation.y = c.base + Math.sin(elapsed * 0.4 + c.ph) * 0.016;
        }
        const spin = elapsed * 2.1;
        platter.rotation.y = spin;
        label2.rotation.y = spin;
        spindle.rotation.y = spin;

        const breathe = 1 + Math.sin(elapsed * 1.7) * 0.03;
        catData.body.scale.y = 0.82 * breathe;
        catData.backHi.position.y = 14.2 + Math.sin(elapsed * 1.7) * 0.35;
        catData.tailPivot.rotation.y = Math.sin(elapsed * 0.95) * 0.13;
        catData.head.rotation.x = 0.06 + Math.sin(elapsed * 1.7 + 0.4) * 0.02;

        if (state.stickyPop > 0.001) {
            state.stickyPop *= Math.pow(0.02, dt);
            const s = 1 + state.stickyPop * 0.1;
            stickyMesh.scale.set(s, s, 1);
        } else if (stickyMesh.scale.x !== 1) {
            stickyMesh.scale.set(1, 1, 1);
        }

        const dp = dust.pts.geometry.attributes.position;
        for (let i = 0; i < dust.seeds.length; i += 1) {
            const s = dust.seeds[i];
            dp.setXYZ(
                i,
                s.x + Math.sin(elapsed * 0.25 * s.sp + s.ph) * 12,
                dust.area.y + ((s.y - dust.area.y + elapsed * 2.2 * s.sp) % dust.area.h),
                s.z + Math.cos(elapsed * 0.2 * s.sp + s.ph) * 9
            );
        }
        dp.needsUpdate = true;
        dust.pts.material.opacity = 0.25 + Math.sin(elapsed * 0.6) * 0.05;

        const sp = steam.pts.geometry.attributes.position;
        for (let i = 0; i < steam.seeds.length; i += 1) {
            const s = steam.seeds[i];
            const cycle = ((elapsed * 0.32 * s.sp + s.ph) % 1 + 1) % 1;
            sp.setXYZ(i, TBLX + 27 + Math.sin(cycle * 5 + s.ph) * 3, 34 + cycle * 19, TBLZ + 2 + Math.cos(cycle * 4 + s.ph) * 3);
        }
        sp.needsUpdate = true;

        renderer.render(scene, camera);
    }

    wrap.addEventListener('pointermove', (e) => {
        if (!isHot()) return;
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const r = wrap.getBoundingClientRect();
        pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pointer.ty = -(((e.clientY - r.top) / r.height - 0.5) * 2);
    });
    wrap.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; });
    wrap.addEventListener('pointercancel', () => { pointer.tx = 0; pointer.ty = 0; });

    window.addEventListener('themechange', (e) => {
        applyTheme(e?.detail?.theme || document.documentElement.dataset.theme);
        if (reduced) renderer.render(scene, camera);
    });

    // ── projected hotspots for 3D framing ─────────────────────────
    const hotspotTargets = {
        'room-window': windowGroup,
        'room-door': doorGroup,
        'room-clipboard': clipGroup,
        'room-corkboard': corkGroup,
        'room-soft-calendar': softCalGroup,
        'room-jar': jarGroup,
        'room-lamp': lampGroup,
        'room-couch': sofaGroup,
        'room-record': recordGroup,
        'room-bed': bedGroup,
        'room-tv': tvGroup,
        'room-mirror': mirrorGroup,
        'room-newspaper': newspaper,
        'room-calendar': wallCalGroup,
        'room-softday': bottleGroup,
    };

    function buildHotspotCSS() {
        const box = new THREE.Box3();
        const v = new THREE.Vector3();
        const lines = [];
        for (const [id, obj] of Object.entries(hotspotTargets)) {
            box.setFromObject(obj);
            let minX = Infinity;
            let maxX = -Infinity;
            let minY = Infinity;
            let maxY = -Infinity;
            for (let i = 0; i < 8; i += 1) {
                v.set(
                    i & 1 ? box.max.x : box.min.x,
                    i & 2 ? box.max.y : box.min.y,
                    i & 4 ? box.max.z : box.min.z
                ).project(camera);
                const sx = v.x * 0.5 + 0.5;
                const sy = -v.y * 0.5 + 0.5;
                minX = Math.min(minX, sx);
                maxX = Math.max(maxX, sx);
                minY = Math.min(minY, sy);
                maxY = Math.max(maxY, sy);
            }
            let left = minX * 100;
            let top = minY * 100;
            let w = (maxX - minX) * 100;
            let h = (maxY - minY) * 100;
            const pad = ['room-newspaper', 'room-jar', 'room-softday', 'room-clipboard'].includes(id) ? 1.2 : 0.6;
            left -= pad;
            top -= pad;
            w += pad * 2;
            h += pad * 2;
            const wr = wrap.getBoundingClientRect();
            const minW = Math.max(7, (44 / Math.max(1, wr.width)) * 100);
            const minH = Math.max(6.5, (44 / Math.max(1, wr.height)) * 100);
            if (w < minW) { left -= (minW - w) / 2; w = minW; }
            if (h < minH) { top -= (minH - h) / 2; h = minH; }
            lines.push(`.room-scene.room-3d-ready .${id} { left: ${left.toFixed(2)}%; top: ${top.toFixed(2)}%; width: ${w.toFixed(2)}%; height: ${h.toFixed(2)}%; }`);
        }
        let styleEl = document.getElementById('room3d-hotspots');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'room3d-hotspots';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = lines.join('\n');
        hotspotsReady = true;
    }

    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => { if (hotspotsReady) buildHotspotCSS(); }).observe(wrap);
    }

    // ── boot ──────────────────────────────────────────────────────
    drawSticky(state.stickyText);
    applyTheme(theme);
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    updateCamera();
    buildHotspotCSS();
    renderer.render(scene, camera);

    if (!reduced) {
        last = performance.now();
        requestAnimationFrame(frame);
    }

    return {
        setActive(on) {
            active = Boolean(on);
            if (active) {
                last = performance.now();
                if (reduced) renderer.render(scene, camera);
            }
        },
    };
}
