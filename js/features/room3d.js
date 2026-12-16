// Main room — pastel clay diorama (Three.js, lazy-loaded on demand).
// 2D SVG stays the default; this only runs when the visitor flips the room to 3D.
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
    const camera = new THREE.OrthographicCamera(-238, 238, 281, -281, 1, 2400);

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
            g.addColorStop(0, '#3a2e52');
            g.addColorStop(1, '#231c33');
        } else {
            g.addColorStop(0, '#fdf2fb');
            g.addColorStop(1, '#f0dcf6');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        const warm = ctx.createRadialGradient(w * 0.88, h * 0.62, 0, w * 0.88, h * 0.62, w * 0.5);
        warm.addColorStop(0, dark ? 'rgba(255,217,160,0.22)' : 'rgba(255,227,184,0.42)');
        warm.addColorStop(1, 'rgba(255,227,184,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);

        const cool = ctx.createRadialGradient(w * 0.18, h * 0.28, 0, w * 0.18, h * 0.28, w * 0.38);
        cool.addColorStop(0, dark ? 'rgba(120,170,210,0.18)' : 'rgba(205,231,247,0.42)');
        cool.addColorStop(1, 'rgba(205,231,247,0)');
        ctx.fillStyle = cool;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = dark ? 'rgba(201,169,232,0.18)' : 'rgba(155,123,184,0.16)';
        for (let y = 16; y < h; y += 30) {
            for (let x = 16; x < w; x += 34) {
                const ox = (Math.round(y / 30) % 2) ? 17 : 0;
                ctx.beginPath();
                ctx.arc(x + ox, y, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        const top = ctx.createLinearGradient(0, 0, 0, 54);
        top.addColorStop(0, dark ? 'rgba(0,0,0,0.35)' : 'rgba(78,59,92,0.1)');
        top.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, w, 54);
    });

    const floorTex = makeTex(512, 256, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#372c4a');
            g.addColorStop(1, '#241d34');
        } else {
            g.addColorStop(0, '#f1e2f6');
            g.addColorStop(1, '#dbc7ea');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = dark ? 'rgba(155,123,184,0.22)' : 'rgba(169,143,192,0.48)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 17; i += 1) {
            const y = (h * i) / 17;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y + Math.sin(i * 1.5) * 1.4);
            ctx.stroke();
        }
        ctx.lineWidth = 1.5;
        for (let row = 0; row < 17; row += 1) {
            const y0 = (h * row) / 17;
            const y1 = (h * (row + 1)) / 17;
            for (let k = 0; k < 4; k += 1) {
                const x = ((row * 133 + k * 186) % (w - 50)) + 24;
                ctx.beginPath();
                ctx.moveTo(x, y0 + 2);
                ctx.lineTo(x + ((k % 2) ? 4 : -4), y1 - 2);
                ctx.stroke();
            }
        }
        const warm = ctx.createRadialGradient(w * 0.9, h * 0.2, 0, w * 0.9, h * 0.2, w * 0.42);
        warm.addColorStop(0, dark ? 'rgba(255,200,140,0.24)' : 'rgba(255,227,184,0.4)');
        warm.addColorStop(1, 'rgba(255,227,184,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);
        const sh = ctx.createLinearGradient(0, 0, 0, h * 0.18);
        sh.addColorStop(0, dark ? 'rgba(0,0,0,0.4)' : 'rgba(78,59,92,0.16)');
        sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, w, h * 0.2);
    });

    const rugTex = makeTex(512, 240, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const dark = theme === 'dark';
        const cx = w / 2;
        const cy = h / 2;
        const rx = w * 0.42;
        const ry = h * 0.4;
        ctx.strokeStyle = dark ? '#e9a9c6' : '#d98faf';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (let i = -6; i <= 6; i += 1) {
            const y = cy + i * 8;
            ctx.beginPath();
            ctx.moveTo(cx - rx - 4, y);
            ctx.lineTo(cx - rx - 30, y + i * 0.3);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + rx + 4, y);
            ctx.lineTo(cx + rx + 30, y - i * 0.3);
            ctx.stroke();
        }
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            grad.addColorStop(0, '#c67e9f');
            grad.addColorStop(1, '#a96588');
        } else {
            grad.addColorStop(0, '#fbc2d9');
            grad.addColorStop(1, '#eb9dc0');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(200,113,152,0.95)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.93, ry * 0.88, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = dark ? 'rgba(243,236,255,0.36)' : 'rgba(255,249,254,0.7)';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 12]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.84, ry * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 3; i += 1) {
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx * (0.64 - i * 0.16), ry * (0.58 - i * 0.13), 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.fillStyle = dark ? 'rgba(201,169,232,0.72)' : 'rgba(155,123,184,0.55)';
        for (const [hx, hy, s] of [[-0.34, 0.08, 7], [0.3, -0.06, 6], [0.02, 0.28, 5], [-0.12, -0.22, 4]]) {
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
        g.addColorStop(0, '#fbd5e4');
        g.addColorStop(1, '#f2b7cf');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,249,254,0.32)';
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
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,249,254,0.78)';
        for (const y of [h * 0.22, h * 0.52, h * 0.82]) {
            ctx.beginPath();
            for (let x = 0; x <= w; x += 8) {
                const yy = y + Math.sin(x / 18) * 6;
                if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(217,143,175,0.5)';
        for (const y of [h * 0.34, h * 0.67]) {
            ctx.beginPath();
            for (let x = 0; x <= w; x += 8) {
                const yy = y + Math.sin(x / 18 + 1.5) * 5;
                if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
    });

    const corkTex = makeTex(256, 190, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#4a3a5a' : '#cbb5de';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? 'rgba(201,169,232,0.32)' : 'rgba(167,140,184,0.34)';
        for (let i = 0; i < 320; i += 1) {
            const x = (i * 73) % w;
            const y = (i * 131) % h;
            ctx.beginPath();
            ctx.arc(x, y, (i % 3) * 0.5 + 0.8, 0, Math.PI * 2);
            ctx.fill();
        }
        const vig = ctx.createLinearGradient(0, 90, 0, h);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, dark ? 'rgba(0,0,244,0.3)' : 'rgba(78,59,92,0.14)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 90, w, h - 90);
    });

    const softCalTex = makeTex(220, 198, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#43355e' : '#fffdfb';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#b5688a' : '#f2b8cf';
        ctx.fillRect(0, 0, w, 50);
        ctx.fillStyle = dark ? 'rgba(233,223,255,0.3)' : 'rgba(255,255,255,0.4)';
        ctx.fillRect(4, 4, w - 8, 10);
        ctx.fillStyle = dark ? '#c9a9e8' : '#4e3b5c';
        for (let i = 0; i < 5; i += 1) {
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(30 + i * 38, 14, 9, 26, 4) : ctx.rect(30 + i * 38, 14, 9, 26);
            ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        ctx.font = '700 32px Quicksand, sans-serif';
        ctx.fillText('ROSE', w / 2, 84);
        const dots = [[46, 108], [86, 108], [124, 108], [166, 108], [46, 138], [86, 138], [124, 138], [166, 138]];
        dots.forEach(([x, y], i) => {
            ctx.fillStyle = (i === 1 || i === 6) ? (dark ? '#e9a9c6' : '#e9a9c6') : (dark ? '#7a5fa6' : '#d8c7f2');
            ctx.beginPath();
            ctx.arc(x, y, 7, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        ctx.beginPath();
        const hx = 110;
        const hy = 164;
        const s = 10;
        ctx.moveTo(hx, hy + s * 0.55);
        ctx.bezierCurveTo(hx - s * 1.1, hy - s * 0.1, hx - s * 0.45, hy - s * 0.9, hx, hy - s * 0.3);
        ctx.bezierCurveTo(hx + s * 0.45, hy - s * 0.9, hx + s * 1.1, hy - s * 0.1, hx, hy + s * 0.55);
        ctx.fill();
    });

    const wallCalTex = makeTex(200, 226, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#43355e' : '#fffdfb';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#b5688a' : '#f2b8cf';
        ctx.fillRect(0, 0, w, 48);
        ctx.fillStyle = dark ? '#c9a9e8' : '#4e3b5c';
        for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.arc(34 + i * 44, 18, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#c9a9e8' : '#4e3b5c';
        ctx.font = '700 24px Quicksand, sans-serif';
        ctx.fillText('DEC', w / 2, 88);
        ctx.font = '700 66px Quicksand, sans-serif';
        ctx.fillStyle = dark ? '#e9dfff' : '#9b7bb8';
        ctx.fillText('19', w / 2, 158);
        ctx.strokeStyle = dark ? '#c9a9e8' : '#9b7bb8';
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(w / 2, 136, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = dark ? '#c9a9e8' : '#9b7bb8';
        const hx = w / 2;
        const hy = 188;
        const s = 12;
        ctx.beginPath();
        ctx.moveTo(hx, hy + s * 0.55);
        ctx.bezierCurveTo(hx - s * 1.1, hy - s * 0.1, hx - s * 0.45, hy - s * 0.9, hx, hy - s * 0.3);
        ctx.bezierCurveTo(hx + s * 0.45, hy - s * 0.9, hx + s * 1.1, hy - s * 0.1, hx, hy + s * 0.55);
        ctx.fill();
        // sparkles
        ctx.fillStyle = '#ffe9bd';
        for (const [sx, sy, sz] of [[34, 112, 8], [168, 130, 7], [42, 184, 6]]) {
            ctx.beginPath();
            ctx.moveTo(sx, sy - sz);
            ctx.quadraticCurveTo(sx + sz * 0.2, sy - sz * 0.2, sx + sz, sy);
            ctx.quadraticCurveTo(sx + sz * 0.2, sy + sz * 0.2, sx, sy + sz);
            ctx.quadraticCurveTo(sx - sz * 0.2, sy + sz * 0.2, sx - sz, sy);
            ctx.quadraticCurveTo(sx - sz * 0.2, sy - sz * 0.2, sx, sy - sz);
            ctx.fill();
        }
    });

    const artTex = makeTex(200, 140, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#4a3555' : '#fceaf2';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#6f4c7d' : '#cfe6d8';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.76);
        ctx.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.58, h * 0.74);
        ctx.quadraticCurveTo(w * 0.82, h * 0.58, w, h * 0.76);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.fillStyle = dark ? '#ffe9b8' : '#ffe3b8';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.3, 22, 0, Math.PI * 2);
        ctx.fill();
        if (dark) {
            ctx.fillStyle = '#4a3555';
            ctx.beginPath();
            ctx.arc(w * 0.73, h * 0.265, 19, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.beginPath();
            ctx.ellipse(w * 0.28, h * 0.3, 22, 10, 0, 0, Math.PI * 2);
            ctx.ellipse(w * 0.36, h * 0.27, 15, 9, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    const mirrorTex = makeTex(160, 190, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, w, h);
        if (dark) {
            g.addColorStop(0, '#6f8fb5');
            g.addColorStop(1, '#4a5f86');
        } else {
            g.addColorStop(0, '#eaf7fd');
            g.addColorStop(1, '#cfe7f7');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = dark ? 'rgba(233,223,255,0.5)' : 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.25, h * 0.36);
        ctx.lineTo(w * 0.66, h * 0.14);
        ctx.moveTo(w * 0.4, h * 0.46);
        ctx.lineTo(w * 0.58, h * 0.36);
        ctx.stroke();
        ctx.strokeStyle = dark ? 'rgba(233,223,255,0.22)' : 'rgba(242,184,207,0.55)';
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
            g.addColorStop(0, '#bfe0f5');
            g.addColorStop(1, '#ffd49a');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#ffe2a8' : '#ffe3b8';
        ctx.beginPath();
        ctx.arc(w * 0.72, h * 0.3, 16, 0, Math.PI * 2);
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
        const s = 12;
        ctx.beginPath();
        ctx.moveTo(hx, hy + s * 0.55);
        ctx.bezierCurveTo(hx - s * 1.1, hy - s * 0.1, hx - s * 0.45, hy - s * 0.9, hx, hy - s * 0.3);
        ctx.bezierCurveTo(hx + s * 0.45, hy - s * 0.9, hx + s * 1.1, hy - s * 0.1, hx, hy + s * 0.55);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(70, 0);
        ctx.lineTo(20, h);
        ctx.lineTo(0, h);
        ctx.fill();
    });

    const newspaperTex = makeTex(260, 170, (ctx, w, h) => {
        ctx.fillStyle = '#fffdfb';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#4e3b5c';
        ctx.textAlign = 'center';
        ctx.font = '800 26px "Playfair Display", Georgia, serif';
        ctx.fillText('THE KHUSHI TIMES', w / 2, 32);
        ctx.fillRect(12, 40, w - 24, 3);
        ctx.fillRect(12, 46, w - 24, 1.4);
        ctx.font = '700 9px Quicksand, sans-serif';
        ctx.fillStyle = '#7a648c';
        ctx.fillText('A VERY SERIOUS PUBLICATION', w / 2, 58);
        ctx.fillStyle = '#4e3b5c';
        ctx.font = '700 17px "Playfair Display", Georgia, serif';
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
        ctx.fillStyle = dark ? '#1e2c3a' : '#dceffa';
        ctx.fillRect(0, 0, w, h);
        const sh = ctx.createLinearGradient(0, 0, w, h);
        sh.addColorStop(0, 'rgba(255,255,255,0.35)');
        sh.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? 'rgba(243,236,255,0.9)' : '#4e3b5c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const maxWidth = w - 42;
        let fontSize = 38;
        let lines = [];
        const words = String(text || 'i am lucky to have you ♡').split(/\s+/);
        for (let tries = 0; tries < 4; tries += 1) {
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
            if (lines.length <= 4) break;
            fontSize -= 3;
        }
        const lineHeight = fontSize * 1.08;
        const startY = h / 2 - ((lines.length - 1) * lineHeight) / 2 + 4;
        lines.forEach((ln, i) => ctx.fillText(ln, w / 2, startY + i * lineHeight));
        stickyState.tex.needsUpdate = true;
    }

    function drawCalendars() {
        softCalTex.draw(softCalTex.ctx, softCalTex.w, softCalTex.h);
        wallCalTex.draw(wallCalTex.ctx, wallCalTex.w, wallCalTex.h);
        softCalTex.tex.needsUpdate = true;
        wallCalTex.tex.needsUpdate = true;
    }

    // ── animated sky for the window ───────────────────────────────
    const skyC = document.createElement('canvas');
    skyC.width = 250;
    skyC.height = 220;
    const skyCtx = skyC.getContext('2d');
    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const stars = Array.from({ length: 14 }, () => ({
        x: 14 + Math.random() * 222,
        y: 8 + Math.random() * 110,
        r: 0.9 + Math.random() * 1.6,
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
            g.addColorStop(0, '#bae0f6');
            g.addColorStop(0.6, '#ffd9ae');
            g.addColorStop(1, '#ffe6c4');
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
        // hills + tree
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
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(660, 480), wallMat);
    place(wall, 220, 185, -100);
    wall.receiveShadow = true;
    scene.add(wall);

    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex.tex, roughness: 0.96, metalness: 0 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(820, 940), floorMat);
    place(floor, 220, 0, 368, -Math.PI / 2, 0, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const baseboardMat = std('#eedff5');
    themed.push({ mat: baseboardMat, day: '#eedff5', night: '#3a3050' });
    add(scene, rbox(900, 12, 6, 3, null, { material: baseboardMat }), 220, 6, -95);

    // rug
    const rugMat = new THREE.MeshStandardMaterial({
        map: rugTex.tex,
        transparent: true,
        alphaTest: 0.4,
        roughness: 1,
        metalness: 0,
    });
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(326, 162), rugMat);
    place(rug, 212, 0.5, 48, -Math.PI / 2, 0, 0);
    rug.receiveShadow = true;
    scene.add(rug);

    // ── window (top-left) ─────────────────────────────────────────
    const windowGroup = new THREE.Group();
    scene.add(windowGroup);
    const frameMat = std('#fff9fe');
    themed.push({ mat: frameMat, day: '#fff9fe', night: '#d9c9ef' });
    const glassMat = new THREE.MeshBasicMaterial({ map: skyTex });
    glassMat.toneMapped = false;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(94, 86), glassMat);
    add(windowGroup, glass, 78, 252, -96.5);
    add(windowGroup, rbox(110, 9, 8, 3, null, { material: frameMat }), 78, 300, -94);
    add(windowGroup, rbox(110, 8, 8, 3, null, { material: frameMat }), 78, 204, -94);
    add(windowGroup, rbox(9, 92, 8, 3, null, { material: frameMat }), 28, 252, -94);
    add(windowGroup, rbox(9, 92, 8, 3, null, { material: frameMat }), 128, 252, -94);
    add(windowGroup, rbox(4.2, 86, 4.4, 1.8, null, { material: frameMat }), 78, 252, -92.6);
    add(windowGroup, rbox(94, 4.2, 4.4, 1.8, null, { material: frameMat }), 78, 252, -92.6);
    add(windowGroup, rbox(120, 8, 16, 3.5, '#e3cdf1'), 78, 200, -88);

    // curtain rod + pleated curtains
    const rodMat = std('#5a446a');
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 144, 12), rodMat);
    add(windowGroup, rod, 78, 307, -84, 0, 0, Math.PI / 2);
    add(windowGroup, new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 10), rodMat), 6, 307, -84);
    add(windowGroup, new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 10), rodMat), 150, 307, -84);

    const curtainMat = std('#f4bdd5', { roughness: 0.95 });
    themed.push({ mat: curtainMat, day: '#f4bdd5', night: '#b76a90' });
    const tieMat = std('#9b7bb8');
    const curtains = [];
    function makeCurtain(cx, mirror) {
        const g = new THREE.Group();
        const count = 5;
        for (let i = 0; i < count; i += 1) {
            const k = Math.abs(i - (count - 1) / 2);
            const rad = 4.9 - k * 0.65;
            const len = 82 - k * 6;
            const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len - rad * 2, 4, 12), curtainMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.position.set((i - (count - 1) / 2) * 6.4, -(len / 2) - 2, -k * 1.5);
            g.add(mesh);
        }
        const tie = new THREE.Mesh(new THREE.TorusGeometry(9.5, 1.3, 8, 18), tieMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(0, -48, 1.6);
        g.add(tie);
        g.position.set(cx, 305, -82);
        g.rotation.y = mirror ? -0.12 : 0.12;
        windowGroup.add(g);
        curtains.push({ g, base: g.rotation.y, ph: Math.random() * 6 });
    }
    makeCurtain(22, false);
    makeCurtain(134, true);

    // tiny sill plant
    add(windowGroup, new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.2, 5, 12), std('#f2b8cf')), 118, 206, -86);
    for (const [lx, ly, s] of [[-2.2, 211, 2.4], [2, 212, 2.6], [0, 215, 2.2]]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), std('#9fcbb0'));
        leaf.scale.set(1.2, 0.9, 1);
        leaf.position.set(118 + lx, ly, -86);
        windowGroup.add(leaf);
    }

    // framed print above window
    add(scene, rbox(46, 32, 4, 2.5, '#fff9fe'), 78, 330, -96);
    const artMat = new THREE.MeshStandardMaterial({ map: artTex.tex, roughness: 0.95 });
    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(38, 25), artMat);
    place(artPlane, 78, 330, -93.6);
    scene.add(artPlane);

    // ── door ──────────────────────────────────────────────────────
    const doorGroup = new THREE.Group();
    scene.add(doorGroup);
    const doorFrameMat = std('#d8c7f2');
    themed.push({ mat: doorFrameMat, day: '#d8c7f2', night: '#7a5fa6' });
    const doorPanelMat = std('#fceaf2');
    themed.push({ mat: doorPanelMat, day: '#fceaf2', night: '#5e324c' });
    add(doorGroup, rbox(84, 176, 10, 4, null, { material: doorFrameMat }), 58, 88, -97);
    add(doorGroup, rbox(68, 160, 6, 3, null, { material: doorPanelMat }), 58, 86, -92);
    add(doorGroup, rbox(48, 52, 2, 2, null, { material: doorFrameMat }), 58, 126, -88.7);
    add(doorGroup, rbox(48, 60, 2, 2, null, { material: doorFrameMat }), 58, 56, -88.7);
    add(doorGroup, new THREE.Mesh(new THREE.SphereGeometry(3.6, 14, 10), std('#9b7bb8')), 84, 86, -86.5);
    const wreath = new THREE.Mesh(heartGeometry(13, 4, 1.4), std('#f2b8cf'));
    place(wreath, 58, 140, -87.2);
    wreath.castShadow = true;
    doorGroup.add(wreath);
    add(doorGroup, rbox(62, 4, 18, 1.8, '#f2b8cf'), 58, 1.9, -76);
    add(doorGroup, rbox(58, 1.6, 14, 0.8, '#fbd9e5'), 58, 4.1, -76);

    // clipboard between window and corkboard
    const clipGroup = new THREE.Group();
    scene.add(clipGroup);
    add(clipGroup, rbox(28, 38, 3, 2.5, '#fffdfb'), 144, 242, -93, 0, 0, -0.03);
    add(clipGroup, rbox(16, 5, 4, 2, '#f2b8cf'), 144, 262, -92.2, 0, 0, -0.03);
    for (let i = 0; i < 4; i += 1) {
        add(clipGroup, rbox(18 - (i % 2) * 5, 1.6, 1.4, 0.7, '#c9b7e2'), 145, 253 - i * 8, -91.3, 0, 0, -0.03);
    }
    const clipHeart = new THREE.Mesh(heartGeometry(6, 1.6, 0.5), std('#f2b8cf'));
    clipHeart.position.set(144, 226, -91.2);
    clipHeart.rotation.z = -0.03;
    clipGroup.add(clipHeart);

    // ── corkboard ─────────────────────────────────────────────────
    const corkGroup = new THREE.Group();
    scene.add(corkGroup);
    add(corkGroup, rbox(118, 86, 5, 4, '#b99bc7'), 216, 258, -97);
    const corkFace = new THREE.Mesh(new THREE.PlaneGeometry(104, 72), new THREE.MeshStandardMaterial({ map: corkTex.tex, roughness: 1 }));
    place(corkFace, 216, 258, -94.2);
    corkGroup.add(corkFace);
    const notes = [
        { x: 188, y: 272, w: 32, h: 24, fill: '#fffdfb', rot: -0.08 },
        { x: 228, y: 270, w: 36, h: 22, fill: '#f8cfdf', rot: 0.06 },
        { x: 200, y: 242, w: 42, h: 20, fill: '#fceaf2', rot: -0.04 },
    ];
    notes.forEach((n) => {
        add(corkGroup, rbox(n.w, n.h, 2.2, 1.6, n.fill), n.x, n.y, -92.4, 0, 0, n.rot);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), std('#9b7bb8'));
        pin.position.set(n.x, n.y + n.h * 0.28, -90.7);
        corkGroup.add(pin);
    });
    const pinHeart = new THREE.Mesh(heartGeometry(8, 2, 0.6), std('#f2b8cf'));
    pinHeart.position.set(246, 238, -91);
    corkGroup.add(pinHeart);

    // ── soft calendar under corkboard ─────────────────────────────
    const softCalGroup = new THREE.Group();
    scene.add(softCalGroup);
    add(softCalGroup, rbox(64, 58, 4, 4, '#fffdfb'), 210, 184, -96.5);
    const softCalFace = new THREE.Mesh(new THREE.PlaneGeometry(58, 52), new THREE.MeshStandardMaterial({ map: softCalTex.tex, roughness: 0.92 }));
    place(softCalFace, 210, 184, -94.3);
    softCalGroup.add(softCalFace);
    for (let i = 0; i < 4; i += 1) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.8, 6, 14), std('#4e3b5c'));
        place(ring, 190 + i * 13, 213, -94, 0, 0, 0);
        softCalGroup.add(ring);
    }

    // ── wall calendar (DEC 19) ────────────────────────────────────
    const wallCalGroup = new THREE.Group();
    scene.add(wallCalGroup);
    add(wallCalGroup, rbox(64, 72, 4, 4, '#fffdfb'), 368, 318, -96);
    const wallCalFace = new THREE.Mesh(new THREE.PlaneGeometry(58, 66), new THREE.MeshStandardMaterial({ map: wallCalTex.tex, roughness: 0.92 }));
    place(wallCalFace, 368, 318, -93.7);
    wallCalGroup.add(wallCalFace);
    for (let i = 0; i < 4; i += 1) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.8, 6, 14), std('#4e3b5c'));
        place(ring, 350 + i * 12, 354, -93.4, 0, 0, 0);
        wallCalGroup.add(ring);
    }

    // ── sticky note (text synced from #reminder-main) ─────────────
    const stickyMat = new THREE.MeshStandardMaterial({ map: stickyState.tex, roughness: 0.95 });
    const stickyMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 52), stickyMat);
    place(stickyMesh, 296, 202, -94, 0, 0, -0.045);
    stickyMesh.receiveShadow = true;
    scene.add(stickyMesh);
    add(scene, rbox(23, 6, 1.2, 0.6, '#fff5fb'), 296, 229, -92.7, 0, 0, 0.02);

    // ── mirror ────────────────────────────────────────────────────
    const mirrorGroup = new THREE.Group();
    scene.add(mirrorGroup);
    const mirrorRing = new THREE.Mesh(new THREE.TorusGeometry(24, 3.6, 12, 36), std('#d8c7f2'));
    mirrorRing.scale.set(1, 1.18, 1);
    place(mirrorRing, 392, 190, -94.5);
    mirrorRing.castShadow = true;
    mirrorGroup.add(mirrorRing);
    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(40, 48), new THREE.MeshStandardMaterial({ map: mirrorTex.tex, roughness: 0.35, metalness: 0.2 }));
    place(mirrorFace, 392, 190, -93.6);
    mirrorGroup.add(mirrorFace);
    const mirrorStar = new THREE.Mesh(new THREE.OctahedronGeometry(3.4, 0), std('#ffe9bd'));
    place(mirrorStar, 410, 214, -92.4, 0, 0, 0);
    mirrorGroup.add(mirrorStar);

    // ── shelf + books + reason jar ────────────────────────────────
    const shelfGroup = new THREE.Group();
    scene.add(shelfGroup);
    add(shelfGroup, rbox(114, 7, 12, 3, '#f7e6f3'), 346, 240, -94);
    add(shelfGroup, rbox(5, 9, 10, 2, '#f7e6f3'), 296, 234, -94);
    add(shelfGroup, rbox(5, 9, 10, 2, '#f7e6f3'), 396, 234, -94);
    const bookCols = [['#f2b8cf', 296, 21], ['#9cbca8', 303.5, 25], ['#ffe3b8', 311, 17], ['#d8c7f2', 318.5, 23]];
    bookCols.forEach(([color, bx, bh]) => {
        add(shelfGroup, rbox(6.5, bh, 9, 1.6, color), bx, 243.5 + bh / 2, -93);
    });
    add(shelfGroup, rbox(16, 12, 8, 1.5, '#fff9fe'), 390, 249.5, -93, 0, 0, 0.04);
    add(shelfGroup, rbox(3, 3, 6, 1, '#9cbca8'), 380, 245, -93);

    const jarGroup = new THREE.Group();
    scene.add(jarGroup);
    // glow behind jar
    const jarGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex.tex,
        color: 0xffe3b0,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
    }));
    jarGlow.scale.set(58, 58, 1);
    jarGlow.position.set(345, 262, -87);
    scene.add(jarGlow);
    const jarBodyMat = std('#f6d4e5', { roughness: 0.45 });
    add(jarGroup, rbox(28, 31, 15, 7, null, { material: jarBodyMat }), 345, 261, -93);
    add(jarGroup, rbox(23, 7, 12, 3.5, '#d8c7f2'), 345, 279.5, -93);
    // paper slips peeking (decor on jar front)
    const slips = [
        { x: 339, y: 266, rot: 0.16, color: '#fffdfb' },
        { x: 351, y: 263, rot: -0.12, color: '#fceaf2' },
        { x: 345, y: 252, rot: 0.05, color: '#fffdfb' },
    ];
    slips.forEach((s) => {
        add(jarGroup, rbox(11, 8, 2, 1.4, s.color), s.x, s.y, -84.9, 0, 0, s.rot);
    });
    const jarHeart = new THREE.Mesh(heartGeometry(8, 1.6, 0.5), std('#9b7bb8'));
    place(jarHeart, 345, 248, -84.2);
    jarGroup.add(jarHeart);
    const jarSpark = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), std('#ffe9bd'));
    place(jarSpark, 361, 275, -86);
    jarGroup.add(jarSpark);

    // ── fairy lights across the top wall ──────────────────────────
    const bulbMatWarm = new THREE.MeshBasicMaterial({ color: 0xffe8b6 });
    bulbMatWarm.toneMapped = false;
    const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(132, 342, -95),
        new THREE.Vector3(196, 332, -95),
        new THREE.Vector3(256, 340, -95),
        new THREE.Vector3(316, 330, -95),
        new THREE.Vector3(340, 338, -95),
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 36, 0.7, 6, false), std('#8f72ad')));
    const fairyGlowSprites = [];
    for (let i = 0; i <= 10; i += 1) {
        const p = wireCurve.getPoint(i / 10);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), bulbMatWarm);
        bulb.position.set(p.x, p.y - 3.2, p.z + 1);
        bulb.scale.set(1, 1.15, 1);
        scene.add(bulb);
        if (i % 2 === 0) {
            const spr = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowTex.tex,
                color: 0xffe3b0,
                blending: THREE.AdditiveBlending,
                transparent: true,
                opacity: 0.36,
                depthWrite: false,
            }));
            spr.position.set(p.x, p.y - 3.2, p.z + 2);
            spr.scale.set(16, 16, 1);
            scene.add(spr);
            fairyGlowSprites.push(spr);
        }
    }

    // ── floor lamp (right corner) ─────────────────────────────────
    const lampGroup = new THREE.Group();
    scene.add(lampGroup);
    add(lampGroup, new THREE.Mesh(new THREE.CylinderGeometry(15, 17, 4.5, 24), std('#c9a9e8')), 414, 2.4, -30);
    add(lampGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 128, 12), std('#5a446a')), 414, 68, -30);
    const lampShadeMat = std('#ffd3dd', { roughness: 0.72, side: THREE.DoubleSide });
    themed.push({ mat: lampShadeMat, day: '#ffd3dd', night: '#e7a8c2' });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(8, 23, 25, 30, 1, true), lampShadeMat);
    shade.castShadow = false;
    add(lampGroup, shade, 414, 145, -30);
    const shadeRim = new THREE.Mesh(new THREE.TorusGeometry(23, 1.5, 8, 34), std('#f2a9c2'));
    shadeRim.rotation.x = Math.PI / 2;
    add(lampGroup, shadeRim, 414, 132.5, -30);
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
    add(lampGroup, new THREE.Mesh(new THREE.SphereGeometry(4.6, 14, 10), lampBulbMat), 414, 133, -30);

    const lampGlowMat = new THREE.SpriteMaterial({
        map: glowTex.tex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
    });
    const lampGlow = new THREE.Sprite(lampGlowMat);
    lampGlow.scale.set(100, 100, 1);
    lampGlow.position.set(414, 136, -22);
    scene.add(lampGlow);
    const lampConeMat = new THREE.MeshBasicMaterial({
        color: 0xffe3b4,
        transparent: true,
        opacity: 0.035,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const lampCone = new THREE.Mesh(new THREE.ConeGeometry(50, 104, 28, 1, true), lampConeMat);
    add(scene, lampCone, 414, 80, -30);

    // ── tv + console (left) ───────────────────────────────────────
    const tvGroup = new THREE.Group();
    scene.add(tvGroup);
    add(tvGroup, rbox(78, 22, 28, 5, '#e9c4e2'), 58, 17, 30);
    add(tvGroup, rbox(84, 4.5, 31, 2.2, '#f6e0ee'), 58, 29.5, 30);
    for (const lx of [-30, 30]) {
        for (const lz of [-9, 9]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2, 7, 10), std('#5a446a'));
            leg.castShadow = true;
            add(tvGroup, leg, 58 + lx, 3.5, 30 + lz);
        }
    }
    // console front
    add(tvGroup, rbox(76, 18, 3.5, 2.5, '#f4d4e7'), 58, 16, 44.6);
    add(tvGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 2, 14), std('#c9a9e8')), 34, 16, 46.4, Math.PI / 2, 0, 0);
    add(tvGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 2, 14), std('#c9a9e8')), 48, 16, 46.4, Math.PI / 2, 0, 0);
    add(tvGroup, rbox(22, 8, 3, 2.5, '#f2b8cf'), 76, 16, 46);
    // tv set
    add(tvGroup, rbox(64, 40, 8, 4.5, '#4a3a5c', { roughness: 0.55 }), 58, 52, 28);
    add(tvGroup, rbox(32, 4, 12, 2, '#5a446a'), 58, 31, 28);
    const tvMat = new THREE.MeshBasicMaterial({ map: tvTex.tex });
    tvMat.toneMapped = false;
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(54, 31), tvMat);
    place(tvScreen, 58, 52, 32.3);
    tvGroup.add(tvScreen);
    add(tvGroup, new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1.6, 12), std('#f2b8cf')), 78, 38, 32.2, Math.PI / 2, 0, 0);

    // ── sofa ──────────────────────────────────────────────────────
    const sofaGroup = new THREE.Group();
    scene.add(sofaGroup);
    const sofaPink = std('#f5bcd3');
    const sofaDeep = std('#eea5c2');
    const sofaCushion = std('#fce4ef', { roughness: 0.95 });
    const blushMat = std('#fff6fc', { roughness: 0.96 });
    for (const lx of [-56, 56]) {
        for (const lz of [-22, 22]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 9, 10), std('#5a446a'));
            leg.castShadow = true;
            add(sofaGroup, leg, 166 + lx, 4.5, 12 + lz);
        }
    }
    add(sofaGroup, rbox(134, 16, 62, 7, null, { material: sofaDeep }), 166, 16, 12);
    // seat cushions
    add(sofaGroup, rbox(62, 14, 54, 6, null, { material: blushMat }), 132, 31, 14);
    add(sofaGroup, rbox(62, 14, 54, 6, null, { material: blushMat }), 198, 31, 14);
    // backrest
    add(sofaGroup, rbox(138, 42, 15, 9, null, { material: sofaPink }), 166, 45, -15);
    add(sofaGroup, rbox(62, 26, 11, 7, null, { material: sofaCushion }), 132, 46, -8);
    add(sofaGroup, rbox(62, 26, 11, 7, null, { material: sofaCushion }), 198, 46, -8);
    // armrests
    add(sofaGroup, rbox(15, 36, 62, 7.5, null, { material: sofaPink }), 101, 34, 12);
    add(sofaGroup, rbox(15, 36, 62, 7.5, null, { material: sofaPink }), 231, 34, 12);
    // back top highlight rail
    add(sofaGroup, rbox(142, 8, 18, 4, null, { material: sofaPink }), 166, 68, -15);
    // heart pillow
    const sofaHeart = new THREE.Mesh(heartGeometry(13, 4.5, 1.2), std('#f6c4d9', { roughness: 0.95 }));
    place(sofaHeart, 142, 46, 1, -0.06, 0.12, -0.08);
    sofaHeart.castShadow = true;
    sofaGroup.add(sofaHeart);
    // throw blanket on right armrest
    const throwSofa = new THREE.Group();
    add(throwSofa, rbox(22, 7, 40, 3.5, '#d8c7f2'), 0, 0, 0);
    add(throwSofa, rbox(22, 22, 6, 3.5, '#d8c7f2'), 0, -11, 17);
    place(throwSofa, 231, 53, 14, 0, 0, 0);
    throwSofa.children.forEach((c) => { c.castShadow = true; });
    sofaGroup.add(throwSofa);

    // ── record cabinet + player ───────────────────────────────────
    const recordGroup = new THREE.Group();
    scene.add(recordGroup);
    add(recordGroup, rbox(78, 50, 46, 8, '#e9c4e2'), 274, 30, 4);
    add(recordGroup, rbox(84, 6.5, 52, 3, '#f4d4e7'), 274, 58, 4);
    add(recordGroup, rbox(66, 14, 4, 3, '#f4d4e7'), 274, 32, 26.5);
    add(recordGroup, new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 10), std('#8f6bb0')), 274, 32, 29.3);
    for (const lx of [-31, 31]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 10, 10), std('#5a446a'));
        leg.castShadow = true;
        add(recordGroup, leg, 274 + lx, 5, 4);
    }
    // books beside cabinet / on top
    add(recordGroup, rbox(7, 19, 12, 1.6, '#f2b8cf'), 311, 71, 4);
    add(recordGroup, rbox(7, 16, 11, 1.6, '#ffe3b8'), 319.5, 69.5, 4);

    const playerGroup = new THREE.Group();
    add(playerGroup, rbox(60, 11, 34, 3.2, '#4a3a5c', { roughness: 0.6 }), 0, 0, 0);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 2.4, 28), std('#f2b3cc', { roughness: 0.55 }));
    add(playerGroup, platter, -9, 6.8, 0);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.5, 20), std('#fff1f7'));
    add(playerGroup, label, -9, 8.2, 0);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2, 8), std('#5a446a'));
    add(playerGroup, spindle, -9, 9, 0);
    for (const r of [8, 10.4]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.26, 6, 32), std('#d884a5'));
        ring.rotation.x = Math.PI / 2;
        add(playerGroup, ring, -9, 8.05, 0);
    }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 21, 8), std('#e9d6f4'));
    add(playerGroup, arm, 13, 9.4, 7, 0.1, -0.7, 1.1);
    add(playerGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2, 12), std('#d8c7f2')), 18, 7.8, 10);
    add(playerGroup, new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1.2, 14), std('#f2b8cf')), 19, 0, 17.3, Math.PI / 2, 0, 0);
    add(playerGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 12), std('#d8c7f2')), 12, 0, 17.3, Math.PI / 2, 0, 0);
    place(playerGroup, 274, 69, 4, 0, -0.05, 0);
    recordGroup.add(playerGroup);

    // ── bed ───────────────────────────────────────────────────────
    const bedGroup = new THREE.Group();
    scene.add(bedGroup);
    const BX = 376;
    const BZ = 10;
    const pinkMat = std('#f5bcd3');
    const pinkDeepMat = std('#eea5c2');
    const creamMat = std('#fff8fd', { roughness: 0.92 });
    const cloneRep = (texture, rx, ry) => {
        const t = texture.clone();
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        t.needsUpdate = true;
        return t;
    };
    const blanketTopMat = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 1.6, 0.62), roughness: 0.95 });
    const blanketFrontMat = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 1.6, 0.92), roughness: 0.95 });
    const blanketSideMat = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 0.45, 0.9), roughness: 0.95 });
    const pillowMat = std('#fff6fc', { roughness: 0.96 });

    add(bedGroup, rbox(126, 14, 82, 7, null, { material: pinkDeepMat }), BX, 9, BZ);
    for (const lx of [-52, 52]) {
        for (const lz of [-32, 32]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 9, 10), std('#5a446a'));
            leg.castShadow = true;
            add(bedGroup, leg, BX + lx, 4, BZ + lz);
        }
    }
    add(bedGroup, rbox(120, 20, 74, 9, null, { material: creamMat }), BX, 26, BZ);
    // headboard
    add(bedGroup, rbox(132, 56, 12, 10, null, { material: pinkMat }), BX, 48, BZ - 40);
    add(bedGroup, rbox(136, 10, 15, 5, null, { material: pinkMat }), BX, 77, BZ - 39);
    for (let i = 0; i < 4; i += 1) {
        for (let j = 0; j < 2; j += 1) {
            const btn = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), std('#f8c4da'));
            add(bedGroup, btn, BX - 42 + i * 28, 60 - j * 20, BZ - 33.6);
        }
    }
    // pillows
    const p1 = add(bedGroup, rbox(40, 15, 28, 7, null, { material: pillowMat }), BX - 30, 43.5, BZ - 8, 0.04, 0.06, 0.03);
    const p2 = add(bedGroup, rbox(40, 15, 28, 7, null, { material: pillowMat }), BX + 30, 43.5, BZ - 8, -0.02, -0.05, -0.03);
    for (const p of [p1, p2]) {
        for (const s of [-1, 1]) {
            const btn = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), std('#ead3e8'));
            btn.position.set(s * 11, 7.6, 0);
            p.add(btn);
        }
    }
    // heart cushion between pillows
    const heartCushion = new THREE.Mesh(heartGeometry(16, 5.5, 1.6), std('#f3b3cd', { roughness: 0.95 }));
    place(heartCushion, BX, 45.5, BZ - 4, -0.1, 0.08, -0.04);
    heartCushion.castShadow = true;
    bedGroup.add(heartCushion);
    // blanket
    add(bedGroup, rbox(122, 6, 62, 4.5, null, { material: blanketTopMat }), BX, 39.5, BZ + 9);
    add(bedGroup, rbox(122, 30, 8, 5, null, { material: blanketFrontMat }), BX, 24.5, BZ + 49);
    add(bedGroup, rbox(8, 28, 58, 4.5, null, { material: blanketSideMat }), BX + 60.5, 25, BZ + 10);
    add(bedGroup, rbox(123, 6, 8, 3, '#fbd3e1'), BX, 42.2, BZ + 47.2);

    // cat on the bed
    const catData = makeCat(std);
    catData.group.scale.setScalar(0.72);
    catData.group.position.set(BX + 12, 42.2, BZ + 24);
    catData.group.rotation.y = -0.08;
    bedGroup.add(catData.group);

    // slippers on floor near bed
    for (const [sx, sz, ry] of [[352, 66, 0.22], [370, 68, 0.06]]) {
        add(scene, rbox(18, 4.5, 10, 2.4, '#f4b7d0'), sx, 2.5, sz, 0, ry, 0);
        const lining = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), std('#fff5fb'));
        lining.scale.set(1.45, 0.32, 0.85);
        add(scene, lining, sx, 4.8, sz + 1, 0, ry, 0);
    }

    // folded throw at bed foot corner (decorative)
    const footThrow = new THREE.Group();
    add(footThrow, rbox(30, 6, 22, 3, '#f0aecb'), 0, 0, 0);
    add(footThrow, rbox(28, 5.5, 20, 3, '#f9cfe0'), 0, 5.2, 0);
    place(footThrow, BX - 38, 46, BZ + 30, 0, 0.05, 0);
    footThrow.children.forEach((c) => { c.castShadow = true; });
    bedGroup.add(footThrow);

    // hot water bottle — its own group so it gets a hotspot
    const bottleGroup = new THREE.Group();
    const bottleMat = std('#f4b6d0', { roughness: 0.88 });
    const bottleBody = new THREE.Mesh(new THREE.CapsuleGeometry(8.6, 13, 6, 16), bottleMat);
    bottleBody.scale.z = 0.62;
    bottleBody.castShadow = true;
    bottleBody.receiveShadow = true;
    bottleGroup.add(bottleBody);
    const bottleCap = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 4, 14), std('#9b7bb8'));
    bottleCap.castShadow = true;
    bottleCap.position.y = 16.8;
    bottleGroup.add(bottleCap);
    const bottleHeart = new THREE.Mesh(heartGeometry(8.5, 1.3, 0.4), std('#fff8fe'));
    bottleHeart.position.set(0, 0.6, 5.7);
    bottleGroup.add(bottleHeart);
    place(bottleGroup, BX - 48, 55, BZ + 26);
    scene.add(bottleGroup);

    // ── coffee table + newspaper + mug ────────────────────────────
    const tableGroup = new THREE.Group();
    scene.add(tableGroup);
    add(tableGroup, rbox(96, 6, 38, 3.5, '#e3cdf1'), 178, 24, 58);
    for (const lx of [-40, 40]) {
        for (const lz of [-14, 14]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 21, 10), std('#5a446a'));
            leg.castShadow = true;
            add(tableGroup, leg, 178 + lx, 10.5, 58 + lz);
        }
    }
    // books
    add(tableGroup, rbox(25, 3.4, 18, 1.5, '#a8cdb5'), 140, 28.7, 62, 0, 0.18, 0);
    add(tableGroup, rbox(22, 3, 16, 1.4, '#f2b8cf'), 141, 32, 62, 0, 0.08, 0.02);
    // mug
    add(tableGroup, new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4, 6.4, 18), std('#fff9fe')), 214, 29.2, 64);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.9, 8, 14), std('#fff9fe'));
    place(handle, 220, 29.5, 64, 0, Math.PI / 2, 0);
    tableGroup.add(handle);

    // newspaper (plane on table)
    const newspaperMat = new THREE.MeshStandardMaterial({ map: newspaperTex.tex, roughness: 0.95 });
    const newspaper = new THREE.Mesh(new THREE.PlaneGeometry(52, 33), newspaperMat);
    place(newspaper, 180, 27.4, 58, -Math.PI / 2, 0, 0.08);
    newspaper.receiveShadow = true;
    scene.add(newspaper);

    // books on floor left of coffee table
    const stackGroup = new THREE.Group();
    add(stackGroup, rbox(30, 5, 22, 2, '#bcdcf3'), 0, 0, 0, 0, 0.2, 0);
    add(stackGroup, rbox(27, 4.5, 19, 2, '#f2b8cf'), 1, 4.8, 0, 0, -0.08, 0);
    add(stackGroup, rbox(23, 4, 17, 1.8, '#b7d2c0'), -1, 9, 1, 0, 0.1, 0);
    place(stackGroup, 104, 2.5, 52);
    scene.add(stackGroup);

    // floor plant near left wall / door
    const plantGroup = new THREE.Group();
    add(plantGroup, new THREE.Mesh(new THREE.CylinderGeometry(9, 7, 13, 18), std('#f2b8cf')), 0, 6.5, 0);
    add(plantGroup, new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 2.4, 18), std('#f8cfdf')), 0, 13.8, 0);
    const leafA = std('#9fcbb0', { roughness: 0.9 });
    const leafB = std('#7fb89a', { roughness: 0.9 });
    for (const [lx, ly, lz, sx, sy, sz, rz, matl] of [
        [-7, 34, 0, 7, 15, 3, 0.5, leafA], [2, 44, -1, 7.5, 17, 3, -0.15, leafB],
        [10, 35, 1, 6.5, 14, 3, -0.55, leafA], [0, 33, 3, 6, 13, 2.6, 0.05, leafB],
        [-10, 26, 2, 5.5, 10, 2.4, 0.75, leafB],
    ]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), matl);
        leaf.scale.set(sx, sy, sz);
        leaf.position.set(lx, ly, lz);
        leaf.rotation.z = rz;
        leaf.castShadow = true;
        plantGroup.add(leaf);
    }
    place(plantGroup, 10, 0, 8);
    scene.add(plantGroup);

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
    const dust = makePoints(26, 1.9, 0xfff0cf, 0.3, { x: 280, y: 70, z: 0, w: 280, h: 200, d: 110 });
    const steam = makePoints(9, 2.3, 0xffffff, 0.32, { x: 214, y: 34, z: 64, w: 10, h: 1, d: 8 });

    // ── lights ────────────────────────────────────────────────────
    const hemi = new THREE.HemisphereLight(0xfff4fb, 0xc2a9e0, 0.84);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xfff2fb, 0.36);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xd9ecff, 0.96);
    keyLight.position.set(-120, 320, 300);
    keyLight.target.position.set(230, 90, -10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -300;
    keyLight.shadow.camera.right = 300;
    keyLight.shadow.camera.top = 320;
    keyLight.shadow.camera.bottom = -260;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 900;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.04;
    keyLight.shadow.radius = 5;
    scene.add(keyLight, keyLight.target);

    const lampLight = new THREE.PointLight(0xffd7a1, 7000, 0, 2);
    lampLight.position.set(414, 134, -16);
    lampLight.castShadow = false;
    scene.add(lampLight);

    const fillLight = new THREE.DirectionalLight(0xffe8f4, 0.46);
    fillLight.position.set(430, 220, 320);
    fillLight.target.position.set(230, 100, 0);
    scene.add(fillLight, fillLight.target);

    // ── camera ────────────────────────────────────────────────────
    const target = new THREE.Vector3(220, 152, -14);
    function updateCamera(yaw = 0.05, pitch = 0.183) {
        const dist = 760;
        camera.position.set(
            target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
            target.y + Math.sin(pitch) * dist,
            target.z + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        camera.lookAt(target);
        camera.updateMatrixWorld();
    }
    updateCamera();

    // ── scene helpers (cat) ───────────────────────────────────────
    function makeCat(matFn) {
        const group = new THREE.Group();
        const catMat = matFn('#ab91d1', { roughness: 0.9 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(11.5, 20, 14), catMat);
        body.scale.set(1.38, 0.82, 1);
        body.position.set(0, 8.5, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const backHi = new THREE.Mesh(new THREE.SphereGeometry(8.4, 14, 10), matFn('#bda4dd', { roughness: 0.8 }));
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
            const inner = new THREE.Mesh(new THREE.ConeGeometry(2, 4.6, 10), matFn('#f0a9c4'));
            inner.position.set(s * 4.2, 6.5, 1.1);
            inner.rotation.z = -s * 0.28;
            head.add(inner);
            const eye = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.5, 6, 12, Math.PI), matFn('#4d3a63'));
            eye.position.set(s * 2.9, 1.2, 6.9);
            eye.rotation.z = Math.PI;
            eye.rotation.x = -0.1;
            head.add(eye);
            const blush = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), matFn('#f4a5c1', { roughness: 0.9 }));
            blush.scale.set(1.25, 0.65, 0.3);
            blush.position.set(s * 4.7, -1.3, 5.6);
            head.add(blush);
            for (const dy of [-0.8, 0.9]) {
                const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 8, 5), new THREE.MeshBasicMaterial({ color: 0xf6e8ff }));
                whisker.position.set(s * 8.6, -1.7 + dy, 4.8);
                whisker.rotation.z = Math.PI / 2 + s * (dy * 0.18);
                whisker.rotation.y = -s * 0.3;
                head.add(whisker);
            }
        }
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 10), matFn('#d7c4ef'));
        muzzle.scale.set(1.15, 0.85, 0.7);
        muzzle.position.set(0, -2.1, 6.5);
        head.add(muzzle);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), matFn('#f09dbf'));
        nose.scale.set(1.15, 0.85, 0.85);
        nose.position.set(0, -1.2, 8.2);
        head.add(nose);
        const smile = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.3, 6, 10, Math.PI), matFn('#6a5387'));
        smile.position.set(0, -3.1, 7.5);
        head.add(smile);
        head.position.set(-9, 14, 5.5);
        head.rotation.y = -0.2;
        head.rotation.x = 0.06;
        group.add(head);

        for (const [px, pz] of [[-13, 6], [7, 12]]) {
            const paw = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), matFn('#b79dd8'));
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
    const state = {
        stickyText: '',
        stickyPop: 0,
    };

    function applyTheme(next) {
        theme = next === 'dark' ? 'dark' : 'light';
        for (const item of themed) {
            if (item.mat && item.mat.color) item.mat.color.set(theme === 'dark' ? item.night : item.day);
        }
        wallTex.draw(wallTex.ctx, wallTex.w, wallTex.h);
        floorTex.draw(floorTex.ctx, floorTex.w, floorTex.h);
        rugTex.draw(rugTex.ctx, rugTex.w, rugTex.h);
        corkTex.draw(corkTex.ctx, corkTex.w, corkTex.h);
        artTex.draw(artTex.ctx, artTex.w, artTex.h);
        mirrorTex.draw(mirrorTex.ctx, mirrorTex.w, mirrorTex.h);
        tvTex.draw(tvTex.ctx, tvTex.w, tvTex.h);
        softCalTex.tex.needsUpdate = true;
        wallTex.tex.needsUpdate = true;
        floorTex.tex.needsUpdate = true;
        rugTex.tex.needsUpdate = true;
        corkTex.tex.needsUpdate = true;
        artTex.tex.needsUpdate = true;
        mirrorTex.tex.needsUpdate = true;
        tvTex.tex.needsUpdate = true;
        drawCalendars();
        drawSticky(state.stickyText);
        drawSky(0, false);

        if (theme === 'dark') {
            hemi.color.set(0xcfc3f4);
            hemi.groundColor.set(0x4a3a66);
            hemi.intensity = 0.44;
            ambient.intensity = 0.14;
            keyLight.color.set(0x9cc1e8);
            keyLight.intensity = 0.58;
            fillLight.intensity = 0.2;
            lampLight.intensity = 15000;
            lampGlowMat.opacity = 0.85;
            lampGlow.scale.set(112, 112, 1);
            keyLight.shadow.needsUpdate = true;
        } else {
            hemi.color.set(0xfff4fb);
            hemi.groundColor.set(0xc2a9e0);
            hemi.intensity = 0.84;
            ambient.intensity = 0.38;
            keyLight.color.set(0xd9ecff);
            keyLight.intensity = 0.96;
            fillLight.intensity = 0.46;
            lampLight.intensity = 7000;
            lampGlowMat.opacity = 0.42;
            lampGlow.scale.set(90, 90, 1);
            keyLight.shadow.needsUpdate = true;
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
        updateCamera(0.05 + pointer.x * 0.018 + sway, 0.183 + pointer.y * 0.012);

        // sky (throttled ~8fps)
        skyTimer += dt;
        if (skyTimer >= 0.12) {
            drawSky(skyTimer, true);
            skyTimer = 0;
        }

        // lamp glow + fairy lights
        const flicker = 1 + Math.sin(elapsed * 1.6) * 0.014 + Math.sin(elapsed * 4.1) * 0.008;
        const baseLamp = theme === 'dark' ? 15000 : 7000;
        lampLight.intensity = baseLamp * flicker;
        lampGlowMat.opacity = (theme === 'dark' ? 0.85 : 0.42) * flicker;
        const glowScale = (theme === 'dark' ? 112 : 90) * (0.98 + 0.03 * Math.sin(elapsed * 1.1));
        lampGlow.scale.set(glowScale, glowScale, 1);
        fairyGlowSprites.forEach((spr, i) => {
            spr.material.opacity = (theme === 'dark' ? 0.5 : 0.3) * (0.75 + Math.sin(elapsed * 1.4 + i * 1.3) * 0.25);
        });

        // curtains
        for (const c of curtains) {
            c.g.rotation.z = Math.sin(elapsed * 0.65 + c.ph) * 0.014;
            c.g.rotation.y = c.base + Math.sin(elapsed * 0.4 + c.ph) * 0.016;
        }
        // record
        const spin = elapsed * 2.1;
        platter.rotation.y = spin;
        label.rotation.y = spin;
        spindle.rotation.y = spin;
        // cat
        const breathe = 1 + Math.sin(elapsed * 1.7) * 0.03;
        catData.body.scale.y = 0.82 * breathe;
        catData.backHi.position.y = 14.2 + Math.sin(elapsed * 1.7) * 0.35;
        catData.tailPivot.rotation.y = Math.sin(elapsed * 0.95) * 0.13;
        catData.head.rotation.x = 0.06 + Math.sin(elapsed * 1.7 + 0.4) * 0.02;

        // sticky pop scale
        if (state.stickyPop > 0.001) {
            state.stickyPop *= Math.pow(0.02, dt);
            const s = 1 + state.stickyPop * 0.12;
            stickyMesh.scale.set(s, s, 1);
        } else if (stickyMesh.scale.x !== 1) {
            stickyMesh.scale.set(1, 1, 1);
        }

        // dust motes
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
        dust.pts.material.opacity = 0.26 + Math.sin(elapsed * 0.6) * 0.05;

        // mug steam
        const sp = steam.pts.geometry.attributes.position;
        for (let i = 0; i < steam.seeds.length; i += 1) {
            const s = steam.seeds[i];
            const cycle = ((elapsed * 0.32 * s.sp + s.ph) % 1 + 1) % 1;
            sp.setXYZ(i, 214 + Math.sin(cycle * 5 + s.ph) * 3 + 0, 34 + cycle * 20, 64 + Math.cos(cycle * 4 + s.ph) * 3);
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
            // padding + minimum tap size
            let left = minX * 100;
            let top = minY * 100;
            let w = (maxX - minX) * 100;
            let h = (maxY - minY) * 100;
            const padX = id === 'room-newspaper' || id === 'room-jar' || id === 'room-softday' ? 1.4 : 0.7;
            const padY = id === 'room-newspaper' || id === 'room-jar' || id === 'room-softday' ? 1.6 : 0.7;
            left -= padX;
            top -= padY;
            w += padX * 2;
            h += padY * 2;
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
    // freeze static shadow map once (lights/camera don't move; saves a full shadow pass every frame)
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    buildHotspotCSS();
    updateCamera();
    buildHotspotCSS();
    renderer.render(scene, camera);

    if (!reduced) {
        last = performance.now();
        requestAnimationFrame(frame);
    }

    const api = {
        setActive(on) {
            active = Boolean(on);
            if (active) {
                last = performance.now();
                if (reduced) renderer.render(scene, camera);
            }
        },
    };
    return api;
}
