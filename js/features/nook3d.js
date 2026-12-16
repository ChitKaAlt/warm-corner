// Rose Days nook — pastel clay diorama (Three.js, lazy-loaded).
// Keeps the SVG scene underneath as an instant fallback.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

let started = false;

function createNoiseTexture(THREE, size, inner, outer) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, outer);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function heartShape(size) {
    const s = size;
    const shape = new THREE.Shape();
    const x = 0;
    const y = 0;
    shape.moveTo(x, y - 0.52 * s);
    shape.bezierCurveTo(x - 0.55 * s, y + 0.02 * s, x - 0.98 * s, y + 0.46 * s, x - 0.5 * s, y + 0.78 * s);
    shape.bezierCurveTo(x - 0.2 * s, y + 0.98 * s, x, y + 0.74 * s, x, y + 0.54 * s);
    shape.bezierCurveTo(x, y + 0.74 * s, x + 0.2 * s, y + 0.98 * s, x + 0.5 * s, y + 0.78 * s);
    shape.bezierCurveTo(x + 0.98 * s, y + 0.46 * s, x + 0.55 * s, y + 0.02 * s, x, y - 0.52 * s);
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

export async function initNook3D() {
    if (started) return null;
    started = true;

    const wrap = document.querySelector('.softday-nook');
    const canvas = document.getElementById('nook-canvas');
    if (!wrap || !canvas) return null;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
        });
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
    const camera = new THREE.OrthographicCamera(-266, 266, 145, -145, 1, 2000);

    // ── theme state ───────────────────────────────────────────────
    let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const themed = [];
    let lampOn = !wrap.classList.contains('lamp-off');
    let lightBase = { hemi: 0.86, key: 0.88, fill: 0.48, ambient: 0.4, lamp: 4800, glow: 0.34, glowScale: 78 };

    const std = (color, opts = {}) => new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.84,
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

    // ── canvas textures ───────────────────────────────────────────
    function makeTex(w, h, draw) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        draw(ctx, w, h);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
        return { canvas: c, ctx, tex, draw };
    }

    const wallTex = makeTex(512, 288, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#392d52');
            g.addColorStop(1, '#211b30');
        } else {
            g.addColorStop(0, '#fdf2fb');
            g.addColorStop(1, '#f0dcf6');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        const warm = ctx.createRadialGradient(w * 0.66, h * 0.24, 0, w * 0.66, h * 0.24, w * 0.52);
        warm.addColorStop(0, dark ? 'rgba(255,217,160,0.24)' : 'rgba(255,227,184,0.5)');
        warm.addColorStop(1, 'rgba(255,227,184,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);

        const cool = ctx.createRadialGradient(w * 0.12, h * 0.34, 0, w * 0.12, h * 0.34, w * 0.42);
        cool.addColorStop(0, dark ? 'rgba(120,170,210,0.2)' : 'rgba(205,231,247,0.46)');
        cool.addColorStop(1, 'rgba(205,231,247,0)');
        ctx.fillStyle = cool;
        ctx.fillRect(0, 0, w, h);

        // wall dots
        ctx.fillStyle = dark ? 'rgba(201,169,232,0.2)' : 'rgba(155,123,184,0.18)';
        for (let y = 18; y < h; y += 34) {
            for (let x = 18; x < w; x += 40) {
                const ox = (Math.round(y / 34) % 2) ? 20 : 0;
                ctx.beginPath();
                ctx.arc(x + ox, y, 1.6, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // soft ceiling shadow
        const top = ctx.createLinearGradient(0, 0, 0, 46);
        top.addColorStop(0, dark ? 'rgba(0,0,0,0.32)' : 'rgba(78,59,92,0.1)');
        top.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, w, 46);
    });

    const floorTex = makeTex(512, 256, (ctx, w, h) => {
        const dark = theme === 'dark';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (dark) {
            g.addColorStop(0, '#2d2539');
            g.addColorStop(1, '#1c1727');
        } else {
            g.addColorStop(0, '#f0dff5');
            g.addColorStop(1, '#dac5e8');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = dark ? 'rgba(155,123,184,0.22)' : 'rgba(169,143,192,0.5)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 7; i += 1) {
            const y = (h * i) / 7;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y + Math.sin(i * 1.7) * 1.6);
            ctx.stroke();
        }
        ctx.lineWidth = 1.5;
        for (let row = 0; row < 7; row += 1) {
            const y0 = (h * row) / 7;
            const y1 = (h * (row + 1)) / 7;
            for (let k = 0; k < 4; k += 1) {
                const x = ((row * 137 + k * 190) % (w - 60)) + 30;
                ctx.beginPath();
                ctx.moveTo(x, y0 + 2);
                ctx.lineTo(x + ((k % 2) ? 4 : -4), y1 - 2);
                ctx.stroke();
            }
        }
        const warm = ctx.createRadialGradient(w * 0.68, h * 0.36, 0, w * 0.68, h * 0.36, w * 0.42);
        warm.addColorStop(0, dark ? 'rgba(255,200,140,0.16)' : 'rgba(255,227,184,0.42)');
        warm.addColorStop(1, 'rgba(255,227,184,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);

        const nearWall = ctx.createLinearGradient(0, 0, 0, h * 0.42);
        nearWall.addColorStop(0, dark ? 'rgba(0,0,0,0.4)' : 'rgba(78,59,92,0.18)');
        nearWall.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = nearWall;
        ctx.fillRect(0, 0, w, h * 0.45);
    });

    const rugTex = makeTex(512, 180, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const dark = theme === 'dark';
        const cx = w / 2;
        const cy = h / 2;
        const rx = w * 0.42;
        const ry = h * 0.42;

        // fringe
        ctx.strokeStyle = dark ? '#e9a9c6' : '#d98faf';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (let i = -5; i <= 5; i += 1) {
            const y = cy + i * 7;
            ctx.beginPath();
            ctx.moveTo(cx - rx - 4, y);
            ctx.lineTo(cx - rx - 28, y + i * 0.3);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + rx + 4, y);
            ctx.lineTo(cx + rx + 28, y - i * 0.3);
            ctx.stroke();
        }
        // body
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
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.93, ry * 0.88, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = dark ? 'rgba(243,236,255,0.36)' : 'rgba(255,249,254,0.7)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 10]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.85, ry * 0.79, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.32)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i += 1) {
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx * (0.62 - i * 0.16), ry * (0.56 - i * 0.13), 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.setLineDash([3, 9]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.74, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = dark ? 'rgba(201,169,232,0.72)' : 'rgba(155,123,184,0.55)';
        for (const [hx, hy, s] of [[-0.32, 0.12, 6], [0.28, -0.08, 5], [0.02, 0.3, 4]]) {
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

    const artTex = makeTex(256, 224, (ctx, w, h) => {
        const dark = theme === 'dark';
        ctx.fillStyle = dark ? '#4a3555' : '#fceaf2';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = dark ? '#6f4c7d' : '#cfe6d8';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.78);
        ctx.quadraticCurveTo(w * 0.3, h * 0.55, w * 0.56, h * 0.76);
        ctx.quadraticCurveTo(w * 0.8, h * 0.62, w, h * 0.78);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.fillStyle = dark ? '#5a3d68' : '#a8cdb5';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.87);
        ctx.quadraticCurveTo(w * 0.4, h * 0.74, w * 0.7, h * 0.87);
        ctx.quadraticCurveTo(w * 0.88, h * 0.8, w, h * 0.87);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.fillStyle = dark ? '#ffe9b8' : '#ffe3b8';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.32, 26, 0, Math.PI * 2);
        ctx.fill();
        if (dark) {
            ctx.fillStyle = '#4a3555';
            ctx.beginPath();
            ctx.arc(w * 0.73, h * 0.285, 23, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.beginPath();
            ctx.ellipse(w * 0.3, h * 0.3, 26, 12, 0, 0, Math.PI * 2);
            ctx.ellipse(w * 0.39, h * 0.27, 18, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#9b7bb8';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.22, h * 0.46);
            ctx.quadraticCurveTo(w * 0.25, h * 0.43, w * 0.28, h * 0.46);
            ctx.quadraticCurveTo(w * 0.31, h * 0.43, w * 0.34, h * 0.46);
            ctx.stroke();
        }
    });

    // ── animated window sky texture ───────────────────────────────
    const skyC = document.createElement('canvas');
    skyC.width = 270;
    skyC.height = 252;
    const skyCtx = skyC.getContext('2d');
    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const drops = Array.from({ length: 30 }, () => ({
        x: Math.random() * 290 - 10,
        y: Math.random() * 270,
        len: 12 + Math.random() * 20,
        speed: 55 + Math.random() * 80,
    }));
    const stars = Array.from({ length: 16 }, () => ({
        x: 18 + Math.random() * 234,
        y: 10 + Math.random() * 120,
        r: 1 + Math.random() * 1.7,
        ph: Math.random() * Math.PI * 2,
    }));

    function drawSky(dt, animate = true) {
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
            g.addColorStop(0, '#b6dcf4');
            g.addColorStop(0.62, '#ffd9ae');
            g.addColorStop(1, '#ffe4c0');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // sun / moon
        const mx = 196;
        const my = 54;
        ctx.save();
        if (dark) {
            const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 62);
            glow.addColorStop(0, 'rgba(255,225,170,0.55)');
            glow.addColorStop(1, 'rgba(255,225,170,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#ffe2a8';
            ctx.beginPath();
            ctx.arc(mx, my, 27, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#254463';
            ctx.beginPath();
            ctx.arc(mx + 12, my - 9, 24, 0, Math.PI * 2);
            ctx.fill();
            // stars
            for (const s of stars) {
                const tw = animate ? 0.72 + Math.sin((performance.now() / 900) + s.ph) * 0.28 : 0.85;
                ctx.globalAlpha = tw;
                ctx.fillStyle = '#fff1c4';
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            // thin night cloud
            ctx.fillStyle = 'rgba(220,225,255,0.16)';
            ctx.beginPath();
            ctx.ellipse(70, 88, 44, 13, 0, 0, Math.PI * 2);
            ctx.ellipse(96, 82, 28, 11, 0, 0, Math.PI * 2);
            ctx.fill();
        } else {
            const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 72);
            glow.addColorStop(0, 'rgba(255,232,185,0.9)');
            glow.addColorStop(1, 'rgba(255,232,185,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#fff0cf';
            ctx.beginPath();
            ctx.arc(mx, my, 28, 0, Math.PI * 2);
            ctx.fill();
            // clouds
            ctx.fillStyle = 'rgba(255,255,255,0.94)';
            ctx.beginPath();
            ctx.ellipse(72, 78, 36, 14, 0, 0, Math.PI * 2);
            ctx.ellipse(98, 70, 26, 14, 0, 0, Math.PI * 2);
            ctx.ellipse(50, 84, 22, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.beginPath();
            ctx.ellipse(168, 108, 26, 9, 0, 0, Math.PI * 2);
            ctx.ellipse(186, 104, 18, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            // birds
            ctx.strokeStyle = 'rgba(78,59,92,0.4)';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(86, 104);
            ctx.quadraticCurveTo(92, 98, 98, 104);
            ctx.quadraticCurveTo(104, 98, 110, 104);
            ctx.moveTo(116, 94);
            ctx.quadraticCurveTo(120, 90, 124, 94);
            ctx.quadraticCurveTo(128, 90, 132, 94);
            ctx.stroke();
        }
        ctx.restore();

        // hills + tree
        ctx.fillStyle = dark ? '#3f6a5e' : '#b7d2c0';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.86);
        ctx.quadraticCurveTo(w * 0.22, h * 0.72, w * 0.48, h * 0.86);
        ctx.quadraticCurveTo(w * 0.72, h * 0.74, w * 0.86, h * 0.86);
        ctx.lineTo(w, h * 0.83);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        ctx.fillStyle = dark ? '#2f5548' : '#9cbfa8';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.92);
        ctx.quadraticCurveTo(w * 0.35, h * 0.85, w * 0.62, h * 0.93);
        ctx.quadraticCurveTo(w * 0.82, h * 0.88, w, h * 0.93);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
        // tree
        ctx.strokeStyle = dark ? '#1e3a32' : '#7e9f8b';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(224, h * 0.92);
        ctx.lineTo(224, h * 0.76);
        ctx.moveTo(224, h * 0.83);
        ctx.lineTo(212, h * 0.74);
        ctx.moveTo(224, h * 0.86);
        ctx.lineTo(236, h * 0.76);
        ctx.stroke();

        // rain streaks
        ctx.strokeStyle = dark ? 'rgba(215,232,255,0.55)' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (const d of drops) {
            if (animate) {
                d.y += d.speed * dt;
                if (d.y > h + 20) {
                    d.y = -24;
                    d.x = Math.random() * 290 - 10;
                }
            }
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 7, d.y + d.len);
            ctx.stroke();
        }
        // droplets on glass
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (const [dx, dy, rx, ry] of [[56, 122, 2.4, 3.6], [132, 96, 2, 3.2], [178, 142, 2.2, 3.4], [96, 178, 2, 3], [214, 118, 1.8, 2.8]]) {
            ctx.beginPath();
            ctx.ellipse(dx, dy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // glass sheen
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(84, 0);
        ctx.lineTo(24, h * 0.72);
        ctx.lineTo(0, h * 0.5);
        ctx.lineTo(0, 0);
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
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(600, 320), wallMat);
    place(wall, 220, 140, -86);
    wall.receiveShadow = true;
    scene.add(wall);

    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex.tex, roughness: 0.96, metalness: 0 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 240), floorMat);
    place(floor, 220, 0, 12, -Math.PI / 2, 0, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const baseboard = std('#eedff5');
    themed.push({ mat: baseboard, day: '#eedff5', night: '#3a3050' });
    add(scene, rbox(560, 15, 7, 3.5, null, { material: baseboard }), 220, 7.5, -81);

    // rug
    const rugMat = new THREE.MeshStandardMaterial({
        map: rugTex.tex,
        transparent: true,
        alphaTest: 0.4,
        roughness: 1,
        metalness: 0,
    });
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(356, 152), rugMat);
    place(rug, 276, 0.55, 42, -Math.PI / 2, 0, 0);
    rug.receiveShadow = true;
    scene.add(rug);

    // ── window ────────────────────────────────────────────────────
    const frameMat = std('#fff9fe');
    themed.push({ mat: frameMat, day: '#fff9fe', night: '#d9c9ef' });
    const glassMat = new THREE.MeshBasicMaterial({ map: skyTex });
    glassMat.toneMapped = false;
    const winGroup = new THREE.Group();
    scene.add(winGroup);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(90, 84), glassMat);
    add(winGroup, glass, 74, 152, -82);
    // frame bars
    add(winGroup, rbox(106, 9, 9, 3, null, { material: frameMat }), 74, 198, -79);
    add(winGroup, rbox(106, 8, 9, 3, null, { material: frameMat }), 74, 106, -79);
    add(winGroup, rbox(9, 88, 9, 3, null, { material: frameMat }), 25, 152, -79);
    add(winGroup, rbox(9, 88, 9, 3, null, { material: frameMat }), 123, 152, -79);
    // mullions
    add(winGroup, rbox(4.5, 84, 5, 2, null, { material: frameMat }), 74, 152, -77.5);
    add(winGroup, rbox(90, 4.5, 5, 2, null, { material: frameMat }), 74, 152, -77.5);
    // sill
    add(winGroup, rbox(118, 8, 17, 3.5, '#e3cdf1'), 74, 103, -73.5);

    // curtain rod
    const rodMat = std('#5a446a');
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 136, 12), rodMat);
    add(winGroup, rod, 74, 208, -68, 0, 0, Math.PI / 2);
    add(winGroup, new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), rodMat), 6, 208, -68);
    add(winGroup, new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), rodMat), 142, 208, -68);

    // pleated curtains (capsule folds)
    const curtainMat = std('#f4bdd5', { roughness: 0.95 });
    themed.push({ mat: curtainMat, day: '#f4bdd5', night: '#b76a90' });
    const tieMat = std('#9b7bb8');
    const curtains = [];
    function makeCurtain(cx, mirror) {
        const g = new THREE.Group();
        const count = 5;
        for (let i = 0; i < count; i += 1) {
            const k = Math.abs(i - (count - 1) / 2);
            const rad = 5.4 - k * 0.75;
            const len = 96 - k * 7;
            const geo = new THREE.CapsuleGeometry(rad, len - rad * 2, 5, 14);
            const mesh = new THREE.Mesh(geo, curtainMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const lx = (i - (count - 1) / 2) * 7.2;
            mesh.position.set(lx, -(len / 2) - 2, -k * 1.8);
            g.add(mesh);
        }
        // tieback
        const tie = new THREE.Mesh(new THREE.TorusGeometry(11, 1.5, 8, 20), tieMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(0, -56, 2);
        g.add(tie);
        g.position.set(cx, 206, -66);
        g.rotation.y = mirror ? -0.14 : 0.14;
        scene.add(g);
        curtains.push({ g, base: g.rotation.y, ph: Math.random() * 6 });
        return g;
    }
    makeCurtain(18, false);
    makeCurtain(130, true);

    // ── framed art ────────────────────────────────────────────────
    add(scene, rbox(56, 48, 5, 3, '#fff9fe'), 366, 190, -82);
    const artMat = new THREE.MeshStandardMaterial({ map: artTex.tex, roughness: 0.95 });
    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(45, 37), artMat);
    place(artPlane, 366, 190, -79.2);
    scene.add(artPlane);
    add(scene, rbox(3, 3, 2, 1, '#b99bc7', { cast: false }), 366, 220, -82);
    add(scene, rbox(1.6, 8, 1.6, 0.8, '#b99bc7', { cast: false }), 366, 216, -82);

    // ── pendant lamp ──────────────────────────────────────────────
    const cordMat = std('#5a446a');
    add(scene, new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 42, 10), cordMat), 286, 229, -22);
    add(scene, new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 4, 16), cordMat), 286, 249, -22);

    const shadeMat = std('#ffd3dd', { roughness: 0.72, side: THREE.DoubleSide });
    themed.push({ mat: shadeMat, day: '#ffd3dd', night: '#e7a8c2' });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(7, 21, 22, 32, 1, true), shadeMat);
    shade.castShadow = false;
    add(scene, shade, 286, 199, -22);

    const rimMat = std('#f2a9c2');
    const rim = new THREE.Mesh(new THREE.TorusGeometry(21, 1.4, 8, 36), rimMat);
    rim.rotation.x = Math.PI / 2;
    add(scene, rim, 286, 188, -22);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
    add(scene, new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), bulbMat), 286, 188, -22);

    const glowMat = new THREE.SpriteMaterial({
        map: glowTex.tex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
    });
    const lampGlow = new THREE.Sprite(glowMat);
    lampGlow.scale.set(92, 92, 1);
    lampGlow.position.set(286, 190, -16);
    scene.add(lampGlow);

    // light cone
    const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffe3b4,
        transparent: true,
        opacity: 0.04,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const lightCone = new THREE.Mesh(new THREE.ConeGeometry(52, 118, 32, 1, true), coneMat);
    add(scene, lightCone, 286, 129, -22, 0, 0, 0);

    // ── nightstand ────────────────────────────────────────────────
    const nsGroup = new THREE.Group();
    scene.add(nsGroup);
    const lilacMat = std('#e9c4e2');
    themed.push({ mat: lilacMat, day: '#e9c4e2', night: '#8f6aa5' });
    const drawerMat = std('#f4d4e7');
    themed.push({ mat: drawerMat, day: '#f4d4e7', night: '#a87bb4' });
    const plumMat = std('#5a446a');

    add(nsGroup, rbox(88, 44, 48, 8, null, { material: lilacMat }), 86, 34, 14);
    add(nsGroup, rbox(94, 7, 54, 3.5, null, { material: drawerMat }), 86, 59.5, 14);
    add(nsGroup, rbox(74, 20, 4, 3, null, { material: drawerMat }), 86, 35, 39.5);
    add(nsGroup, new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), std('#8f6bb0')), 86, 35, 42.4);
    for (const lx of [-34, 34]) {
        for (const lz of [-14, 14]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 14, 12), plumMat);
            leg.castShadow = true;
            add(nsGroup, leg, 86 + lx, 7, 14 + lz);
        }
    }

    // record player on top
    const rpMat = std('#4a3a5c', { roughness: 0.6 });
    const player = new THREE.Group();
    add(player, rbox(64, 12, 40, 3.5, null, { material: rpMat }), 0, 0, 0);
    // platter
    const platterMat = std('#f2b3cc', { roughness: 0.55 });
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 2.6, 32), platterMat);
    add(player, platter, -8, 7.4, 0);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.6, 24), std('#fff1f7'));
    add(player, label, -8, 8.9, 0);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.4, 10), plumMat);
    add(player, spindle, -8, 9.8, 0);
    // grooves
    for (const r of [9, 11.6]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.28, 6, 40), std('#d884a5'));
        ring.rotation.x = Math.PI / 2;
        add(player, ring, -8, 8.75, 0);
    }
    // tonearm
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 24, 10), std('#e9d6f4'));
    add(player, arm, 15, 10, 8, 0.1, -0.72, 1.15);
    add(player, new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 2.4, 14), std('#d8c7f2')), 20, 8.4, 12);
    add(player, new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), std('#f2b8cf')), 4, 8.6, -5);
    // knobs and speaker dots on front
    add(player, new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.4, 16), std('#f2b8cf')), 22, 0, 20.3, Math.PI / 2, 0, 0);
    add(player, new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.4, 14), std('#d8c7f2')), 14, 0, 20.3, Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 2; j += 1) {
            const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 10), std('#9b7bb8'));
            add(player, dot, -24 + i * 5, 2 - j * 4, 20.2, Math.PI / 2, 0, 0);
        }
    }
    player.position.set(86, 68.5, 12);
    player.rotation.y = -0.05;
    nsGroup.add(player);
    const recordSpin = { platter, label, spindle, rings: player.children.filter((c) => c.geometry?.type === 'TorusGeometry') };

    // small candle / jar on nightstand near front-right? books on floor instead
    const book1 = add(scene, rbox(34, 6, 24, 2, '#bcdcf3'), 28, 3.2, 48, 0, 0.22, 0);
    const book2 = add(scene, rbox(30, 5, 21, 2, '#f2b8cf'), 29, 8.6, 47, 0, -0.12, 0);
    const book3 = add(scene, rbox(26, 4.5, 19, 2, '#b7d2c0'), 27, 13.4, 49, 0, 0.1, 0);
    book1.castShadow = book2.castShadow = book3.castShadow = true;

    // ── bed ───────────────────────────────────────────────────────
    const bed = new THREE.Group();
    scene.add(bed);
    const BX = 286;
    const BZ = 8;

    const pinkMat = std('#f5bcd3');
    const pinkDeepMat = std('#eea5c2');
    const creamMat = std('#fff8fd', { roughness: 0.92 });
    const lavenderMat = std('#d8c7f2');
    const cloneRep = (texture, rx, ry) => {
        const t = texture.clone();
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        t.needsUpdate = true;
        return t;
    };
    const blanketMatTop = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 2.4, 0.74), roughness: 0.95, metalness: 0 });
    const blanketMatFront = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 2.4, 1.15), roughness: 0.95, metalness: 0 });
    const blanketMatSide = new THREE.MeshStandardMaterial({ map: cloneRep(blanketTex.tex, 0.68, 1.1), roughness: 0.95, metalness: 0 });
    const blanketMat = new THREE.MeshStandardMaterial({ map: blanketTex.tex, roughness: 0.95, metalness: 0 });

    // base + legs
    add(bed, rbox(252, 16, 92, 8, null, { material: pinkDeepMat }), BX, 10, BZ);
    for (const lx of [-112, 112]) {
        for (const lz of [-36, 36]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(4, 3.2, 10, 12), plumMat);
            leg.castShadow = true;
            add(bed, leg, BX + lx, 4, BZ + lz);
        }
    }
    // mattress
    add(bed, rbox(246, 24, 86, 11, null, { material: creamMat }), BX, 30, BZ);
    // headboard
    add(bed, rbox(262, 78, 14, 12, null, { material: pinkMat }), BX, 54, BZ - 42);
    // tufting buttons
    for (let i = 0; i < 5; i += 1) {
        for (let j = 0; j < 2; j += 1) {
            const btn = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 10), std('#f8c4da'));
            add(bed, btn, BX - 96 + i * 48, 68 - j * 24, BZ - 34.2);
        }
    }
    // headboard top rail
    add(bed, rbox(266, 12, 17, 6, null, { material: pinkMat }), BX, 92, BZ - 41);

    // pillows
    const pillowMat = std('#fff6fc', { roughness: 0.96 });
    const p1 = add(bed, rbox(58, 20, 44, 9.5, null, { material: pillowMat }), BX - 94, 52, BZ - 14, 0.04, 0.07, 0.04);
    const p2 = add(bed, rbox(58, 20, 44, 9.5, null, { material: pillowMat }), BX - 24, 52, BZ - 14, -0.02, -0.05, -0.03);
    // pillow seam dimples
    for (const p of [p1, p2]) {
        for (const s of [-1, 1]) {
            const btn = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), std('#ead3e8'));
            btn.position.set(s * 16, 10, 0);
            p.add(btn);
        }
    }
    // little heart cushion
    const heartCushion = new THREE.Mesh(
        heartGeometry(22, 7, 2),
        std('#f3b3cd', { roughness: 0.95 })
    );
    place(heartCushion, BX + 20, 55.5, BZ - 12, -0.12, 0.14, -0.05);
    heartCushion.castShadow = true;
    heartCushion.receiveShadow = true;
    bed.add(heartCushion);

    // blanket (top, front drape, right drape)
    add(bed, rbox(250, 7, 72, 5, null, { material: blanketMatTop }), BX, 45.5, BZ + 12);
    add(bed, rbox(250, 37, 9, 6, null, { material: blanketMatFront }), BX, 29, BZ + 51.5);
    add(bed, rbox(9, 34, 68, 5, null, { material: blanketMatSide }), BX + 124.5, 29.5, BZ + 13);
    // rolled top edge
    add(bed, rbox(252, 6, 8, 3, '#fbd3e1'), BX, 46.8, BZ + 50.2);

    // folded throw blanket
    const throwGroup = new THREE.Group();
    add(throwGroup, rbox(64, 9, 44, 4, '#f0aecb'), 0, 0, 0);
    add(throwGroup, rbox(61, 8, 41, 4, '#f9cfe0'), 0, 8, 0);
    for (let i = 0; i < 4; i += 1) {
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 8, 8), std('#fff1f8'));
        add(throwGroup, tassel, -23 + i * 15.5, -5.4, 21, 0.25, 0, 0);
    }
    place(throwGroup, BX + 86, 53, BZ + 2, 0, -0.06, 0);
    throwGroup.children.forEach((c) => { c.castShadow = true; c.receiveShadow = true; });
    bed.add(throwGroup);

    // hot water bottle
    const bottle = new THREE.Group();
    const bottleMat = std('#f4b6d0', { roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(11.5, 18, 7, 18), bottleMat);
    body.scale.z = 0.62;
    body.castShadow = true;
    body.receiveShadow = true;
    body.position.y = 0;
    bottle.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 5, 16), std('#9b7bb8'));
    cap.castShadow = true;
    cap.position.y = 22.4;
    bottle.add(cap);
    const bottleHeart = new THREE.Mesh(heartGeometry(11, 1.6, 0.5), std('#fff8fe'));
    bottleHeart.position.set(0, 1, 7.6);
    bottle.add(bottleHeart);
    const bottleSeam = new THREE.Mesh(new THREE.TorusGeometry(11.2, 0.5, 6, 24), std('#de8eb2'));
    bottleSeam.rotation.x = Math.PI / 2;
    bottleSeam.scale.y = 0.62;
    bottleSeam.position.y = 6;
    bottle.add(bottleSeam);
    bottle.position.set(BX + 104, 69, BZ + 36);
    bed.add(bottle);

    // envelope letter
    const letter = new THREE.Group();
    const envMat = std('#fff3fb', { roughness: 0.95 });
    const paper = rbox(45, 29, 2.4, 1.2, null, { material: envMat });
    letter.add(paper);
    const backSheet = rbox(43, 27, 1.2, 0.6, '#fbeaf5', { cast: false });
    backSheet.position.set(1, 2.5, -1.8);
    backSheet.rotation.z = 0.08;
    letter.add(backSheet);
    // envelope flap (triangle)
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-22, 14);
    flapShape.lineTo(22, 14);
    flapShape.lineTo(0, -4);
    flapShape.closePath();
    const flap = new THREE.Mesh(new THREE.ExtrudeGeometry(flapShape, { depth: 1.4, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2 }), std('#f0a6c6'));
    flap.position.z = 1.4;
    flap.castShadow = true;
    letter.add(flap);
    // wax seal heart
    const seal = new THREE.Mesh(heartGeometry(9.5, 1.8, 0.6), std('#e58fb3'));
    seal.position.set(0, 0, 3);
    letter.add(seal);
    const sealGlint = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1f8 }));
    sealGlint.position.set(-1.6, 1.5, 4.4);
    letter.add(sealGlint);
    // wax seal circle base
    const sealBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 1.4, 24), std('#f2a7c4'));
    sealBase.rotation.x = Math.PI / 2;
    sealBase.position.set(0, 0, 2.4);
    letter.add(sealBase);
    letter.scale.setScalar(0.74);
    letter.position.set(BX - 30, 55, BZ + 34);
    letter.rotation.set(-0.5, 0.14, 0.1);
    bed.add(letter);

    // ── sleepy cat ────────────────────────────────────────────────
    const cat = new THREE.Group();
    const catMat = std('#ab91d1', { roughness: 0.9 });
    const catBody = new THREE.Mesh(new THREE.SphereGeometry(11.5, 24, 18), catMat);
    catBody.scale.set(1.38, 0.82, 1);
    catBody.position.set(0, 8.5, 0);
    catBody.castShadow = true;
    catBody.receiveShadow = true;
    cat.add(catBody);
    // highlight on back
    const catBackHi = new THREE.Mesh(new THREE.SphereGeometry(8.4, 18, 12), std('#bda4dd', { roughness: 0.8 }));
    catBackHi.scale.set(1.2, 0.5, 0.8);
    catBackHi.position.set(1, 14.2, -1.5);
    cat.add(catBackHi);

    const head = new THREE.Group();
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(7.6, 22, 16), catMat);
    headMesh.castShadow = true;
    headMesh.position.y = 0;
    head.add(headMesh);
    for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(3.5, 7.5, 14), catMat);
        ear.position.set(s * 4.4, 6.8, 0.2);
        ear.rotation.z = -s * 0.28;
        ear.castShadow = true;
        head.add(ear);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(2, 4.6, 12), std('#f0a9c4'));
        inner.position.set(s * 4.2, 6.5, 1.1);
        inner.rotation.z = -s * 0.28;
        head.add(inner);
        // closed eye arcs
        const eye = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.52, 6, 14, Math.PI), std('#4d3a63'));
        eye.position.set(s * 2.9, 1.2, 6.9);
        eye.rotation.z = Math.PI;
        eye.rotation.x = -0.1;
        head.add(eye);
        // blush
        const blush = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), std('#f4a5c1', { roughness: 0.9 }));
        blush.scale.set(1.25, 0.65, 0.3);
        blush.position.set(s * 4.7, -1.3, 5.6);
        head.add(blush);
        // whiskers
        for (const dy of [-0.8, 0.9]) {
            const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf6e8ff }));
            whisker.position.set(s * 8.6, -1.7 + dy, 4.8);
            whisker.rotation.z = Math.PI / 2 + s * (dy * 0.18);
            whisker.rotation.y = -s * 0.3;
            head.add(whisker);
        }
    }
    // muzzle + nose
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), std('#d7c4ef'));
    muzzle.scale.set(1.15, 0.85, 0.7);
    muzzle.position.set(0, -2.1, 6.5);
    head.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), std('#f09dbf'));
    nose.scale.set(1.15, 0.85, 0.85);
    nose.position.set(0, -1.2, 8.2);
    head.add(nose);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.3, 6, 12, Math.PI), std('#6a5387'));
    smile.position.set(0, -3.1, 7.5);
    head.add(smile);
    head.position.set(-9, 14, 5.5);
    head.rotation.y = -0.16;
    head.rotation.x = 0.06;
    cat.add(head);

    // paws
    for (const [px, pz] of [[-13, 6], [7, 12]]) {
        const paw = new THREE.Mesh(new THREE.SphereGeometry(3, 14, 10), std('#b79dd8'));
        paw.scale.set(1.25, 0.62, 1.5);
        paw.position.set(px, 1.2, pz);
        paw.castShadow = true;
        cat.add(paw);
    }
    // tail curve
    const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(12, 5, -4),
        new THREE.Vector3(19, 4, -8),
        new THREE.Vector3(24, 8, -3),
        new THREE.Vector3(22, 12, 6),
        new THREE.Vector3(16, 12, 11),
    ]);
    const tailPivot = new THREE.Group();
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 2.7, 10, false), catMat);
    tail.castShadow = true;
    tailPivot.add(tail);
    cat.add(tailPivot);
    cat.scale.setScalar(1.24);
    cat.position.set(BX + 52, 49, BZ + 37);
    cat.rotation.y = -0.05;
    bed.add(cat);

    // pouf / floor cushion (foreground-left)
    const poufMat = std('#bcdcf3', { roughness: 0.95 });
    const pouf = new THREE.Mesh(new THREE.SphereGeometry(17, 28, 18), poufMat);
    pouf.scale.set(1.45, 0.62, 1.25);
    pouf.castShadow = true;
    pouf.receiveShadow = true;
    add(scene, pouf, 142, 9.5, 52);
    const poufBtn = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10), std('#9cc2de'));
    poufBtn.scale.set(1, 0.5, 1);
    add(scene, poufBtn, 142, 20.4, 52);
    const poufSeam = new THREE.Mesh(new THREE.TorusGeometry(15.5, 0.8, 8, 32), std('#a6cbe5'));
    poufSeam.rotation.x = Math.PI / 2;
    poufSeam.scale.set(1.36, 1.25, 1);
    add(scene, poufSeam, 142, 13.6, 52);

    // ── extra cozy details ────────────────────────────────────────
    // fairy lights strung across the wall
    const bulbMatWarm = new THREE.MeshBasicMaterial({ color: 0xffe8b6 });
    bulbMatWarm.toneMapped = false;
    const wirePts = [
        new THREE.Vector3(140, 232, -79),
        new THREE.Vector3(196, 224, -79),
        new THREE.Vector3(254, 232, -79),
        new THREE.Vector3(316, 226, -79),
        new THREE.Vector3(372, 232, -79),
        new THREE.Vector3(430, 224, -79),
    ];
    const wireCurve = new THREE.CatmullRomCurve3(wirePts);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 44, 0.75, 6, false), std('#8f72ad')));
    for (let i = 0; i <= 11; i += 1) {
        const t = i / 11;
        const p = wireCurve.getPoint(t);
        const drop = 3.6;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 10), bulbMatWarm);
        bulb.position.set(p.x, p.y - drop, p.z + 1.4);
        bulb.scale.set(1, 1.15, 1);
        scene.add(bulb);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.8, 8), std('#8f72ad'));
        cap.position.set(p.x, p.y - drop + 2.7, p.z + 1.4);
        scene.add(cap);
        if (i % 2 === 0) {
            const spr = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowTex.tex,
                color: 0xffe3b0,
                blending: THREE.AdditiveBlending,
                transparent: true,
                opacity: 0.42,
                depthWrite: false,
            }));
            spr.position.set(p.x, p.y - drop, p.z + 2.2);
            spr.scale.set(19, 19, 1);
            scene.add(spr);
        }
    }

    // floating wall shelf with trailing plant + books
    const shelfMat = std('#f7e6f3', { roughness: 0.9 });
    add(scene, rbox(64, 5, 12, 2.5, null, { material: shelfMat }), 204, 148, -76);
    add(scene, rbox(4, 8, 8, 1.6, null, { material: shelfMat }), 180, 143, -76);
    add(scene, rbox(4, 8, 8, 1.6, null, { material: shelfMat }), 228, 143, -76);
    add(scene, new THREE.Mesh(new THREE.CylinderGeometry(6.5, 5, 9, 18), std('#f2b8cf')), 186, 155, -75);
    add(scene, new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 1.6, 18), std('#f8cfdf')), 186, 159.5, -75);
    const leafMat1 = std('#9fcbb0', { roughness: 0.9 });
    const leafMat2 = std('#7fb89a', { roughness: 0.9 });
    [[-4, 166, 0, 3.2], [4, 168, -1, 3.6], [0, 172, 1, 4], [-7, 163, -2, 2.6], [7, 162, 1, 2.8]].forEach(([lx, ly, lz, r], i) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), i % 2 ? leafMat1 : leafMat2);
        leaf.scale.set(1.2, 0.9, 1.1);
        leaf.position.set(186 + lx, ly, -75 + lz);
        leaf.castShadow = true;
        scene.add(leaf);
    });
    const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(180, 158, -74),
        new THREE.Vector3(175, 148, -70),
        new THREE.Vector3(177, 137, -68),
        new THREE.Vector3(172, 126, -66),
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 16, 0.8, 6, false), leafMat2));
    for (const [vx, vy, vz, s] of [[176, 152, -69, 2.6], [174, 143, -67, 2.4], [176, 134, -66, 2.2], [172, 124, -66, 2.0]]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), leafMat1);
        leaf.scale.set(1.3, 0.75, 0.8);
        leaf.position.set(vx, vy, vz);
        scene.add(leaf);
    }
    add(scene, rbox(5.5, 13, 10, 1.3, '#cdb7e6'), 208, 157, -75, 0, 0.05, 0);
    add(scene, rbox(5, 11, 9.5, 1.3, '#f6c4d8'), 214, 156, -75, 0, -0.03, 0);
    add(scene, rbox(4.5, 12, 9, 1.2, '#bfe0f0'), 226, 156.5, -75, 0, 0.08, 0.03);

    // little plant on the sill
    add(winGroup, new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3.6, 5.5, 14), std('#f2b8cf')), 44, 111, -70);
    for (const [lx, ly, s] of [[-2.4, 118, 2.6], [2.2, 119, 2.8], [0, 122, 2.4]]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), std('#9fcbb0'));
        leaf.scale.set(1.2, 0.9, 1);
        leaf.position.set(44 + lx, ly, -70);
        leaf.castShadow = true;
        winGroup.add(leaf);
    }

    // tiny plant on the nightstand corner
    add(nsGroup, new THREE.Mesh(new THREE.CylinderGeometry(3.6, 2.8, 5, 14), std('#f2b8cf')), 48, 65.5, 24);
    for (const [lx, ly, s] of [[-1.8, 71, 2.2], [1.8, 71.5, 2.4], [0, 74, 2]]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), std('#8fc3a0'));
        leaf.scale.set(1.15, 0.9, 1);
        leaf.position.set(48 + lx, ly, 24);
        nsGroup.add(leaf);
    }

    // slippers by the bed
    for (const [sx, sz, ry] of [[328, 64, 0.25], [350, 67, 0.08]]) {
        add(scene, rbox(20, 5, 11, 2.6, '#f4b7d0'), sx, 2.8, sz, 0, ry, 0);
        const lining = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 8), std('#fff5fb'));
        lining.scale.set(1.5, 0.35, 0.85);
        add(scene, lining, sx, 5.4, sz + 1.2, 0, ry, 0);
    }

    // ── lights ────────────────────────────────────────────────────
    const hemi = new THREE.HemisphereLight(0xfff4fb, 0xc2a9e0, 0.82);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xfff2fb, 0.36);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xd9ecff, 1.0);
    keyLight.position.set(-80, 250, 240);
    keyLight.target.position.set(230, 60, 0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -280;
    keyLight.shadow.camera.right = 280;
    keyLight.shadow.camera.top = 240;
    keyLight.shadow.camera.bottom = -200;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 800;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.04;
    keyLight.shadow.radius = 5;
    scene.add(keyLight, keyLight.target);

    const lampLight = new THREE.PointLight(0xffd7a1, 12000, 0, 2);
    lampLight.position.set(286, 186, -8);
    lampLight.castShadow = false;

    scene.add(lampLight);

    const fillLight = new THREE.DirectionalLight(0xffe8f4, 0.5);
    fillLight.position.set(420, 180, 300);
    fillLight.target.position.set(230, 80, 0);
    scene.add(fillLight, fillLight.target);

    // ── particles: dust motes + steam ─────────────────────────────
    function makePoints(count, size, color, opacity, area, yBase, ySpread, xSpread, zSpread) {
        const positions = new Float32Array(count * 3);
        const seeds = [];
        for (let i = 0; i < count; i += 1) {
            positions[i * 3] = area.x + (Math.random() - 0.5) * xSpread;
            positions[i * 3 + 1] = yBase + Math.random() * ySpread;
            positions[i * 3 + 2] = area.z + (Math.random() - 0.5) * zSpread;
            seeds.push({
                x: positions[i * 3],
                y: positions[i * 3 + 1],
                z: positions[i * 3 + 2],
                ph: Math.random() * Math.PI * 2,
                sp: 0.5 + Math.random(),
            });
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
        return { pts, seeds, baseY: yBase, ySpread };
    }
    const dust = makePoints(32, 2.1, 0xfff0cf, 0.34, { x: 280, z: 0 }, 55, 170, 260, 120);
    const steam = makePoints(12, 2.8, 0xffffff, 0.36, { x: BX + 105, z: BZ + 12 }, 92, 26, 22, 20);

    // ── day/night palette ─────────────────────────────────────────
    function applyTheme(next) {
        theme = next === 'dark' ? 'dark' : 'light';
        for (const item of themed) {
            if (item.mat && item.mat.color) item.mat.color.set(theme === 'dark' ? item.night : item.day);
        }
        wallTex.draw(wallTex.ctx, wallTex.canvas.width, wallTex.canvas.height);
        floorTex.draw(floorTex.ctx, floorTex.canvas.width, floorTex.canvas.height);
        rugTex.draw(rugTex.ctx, rugTex.canvas.width, rugTex.canvas.height);
        artTex.draw(artTex.ctx, artTex.canvas.width, artTex.canvas.height);
        wallTex.tex.needsUpdate = true;
        floorTex.tex.needsUpdate = true;
        rugTex.tex.needsUpdate = true;
        artTex.tex.needsUpdate = true;

        if (theme === 'dark') {
            hemi.color.set(0xcfc3f4);
            hemi.groundColor.set(0x4a3a66);
            keyLight.color.set(0x9cc1e8);
            lightBase = { hemi: 0.42, key: 0.62, fill: 0.22, ambient: 0.12, lamp: 17000, glow: 0.95, glowScale: 108 };
        } else {
            hemi.color.set(0xfff4fb);
            hemi.groundColor.set(0xb79ad6);
            keyLight.color.set(0xd9ecff);
            lightBase = { hemi: 0.86, key: 0.86, fill: 0.48, ambient: 0.4, lamp: 4800, glow: 0.32, glowScale: 76 };
        }
        hemi.intensity = lightBase.hemi * (lampOn ? 1 : 1.04);
        keyLight.intensity = lightBase.key;
        fillLight.intensity = lightBase.fill;
        ambient.intensity = lightBase.ambient * (lampOn ? 1 : 1.2);
        lampLight.intensity = lampOn ? lightBase.lamp : 0;
        glowMat.opacity = lampOn ? lightBase.glow : 0;
        lampGlow.scale.set(lightBase.glowScale, lightBase.glowScale, 1);
        lampGlow.visible = lampOn;
        lightCone.visible = lampOn;
        bulbMat.color.set(lampOn ? 0xfff1cf : 0x9c89b5);
        renderer.toneMappingExposure = 1.0;
        drawSky(0, false);
    }

    // ── camera framing ────────────────────────────────────────────
    const target = new THREE.Vector3(220, 120, -8);
    function updateCamera(yaw = 0.085, pitch = 0.185) {
        const dist = 600;
        camera.position.set(
            target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
            target.y + Math.sin(pitch) * dist,
            target.z + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        camera.lookAt(target);
        camera.updateMatrixWorld();
    }
    updateCamera();

    // ── sizing ────────────────────────────────────────────────────
    function resize() {
        const w = wrap.clientWidth || 440;
        const h = wrap.clientHeight || 240;
        const dprCap = (window.innerWidth < 600 || w < 340) ? 1.5 : 1.75;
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

    // ── animation ─────────────────────────────────────────────────
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let skyTimer = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function isActive() {
        const screen = document.getElementById('screen-softday');
        return visible && wrap.classList.contains('nook-3d-ready') && screen && screen.classList.contains('active') && !document.hidden;
    }

    function frame(now) {
        raf = requestAnimationFrame(frame);
        if (!isActive()) {
            last = now;
            return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const softMode = document.getElementById('app')?.classList.contains('soft-mode');
        if (softMode) {
            // soft mode: hold the moment still, still draw one frame
            renderer.render(scene, camera);
            return;
        }
        elapsed += dt;

        // subtle camera drift / parallax
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.5);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.5);
        const sway = Math.sin(elapsed * 0.22) * 0.006;
        updateCamera(0.085 + pointer.x * 0.022 + sway, 0.185 + pointer.y * 0.014);

        // sky canvas (throttled to ~20fps to keep the texture upload light)
        skyTimer += dt;
        if (skyTimer >= 0.05) {
            drawSky(skyTimer, true);
            skyTimer = 0;
        }

        // lamp presence (unless the lamp easter egg switched it off)
        const flicker = 1 + Math.sin(elapsed * 1.7) * 0.012 + Math.sin(elapsed * 4.3) * 0.006;
        if (lampOn) {
            lampGlow.material.opacity = lightBase.glow * flicker;
            const glowScale = lightBase.glowScale * (0.98 + 0.03 * Math.sin(elapsed * 1.1));
            lampGlow.scale.set(glowScale, glowScale, 1);
            lampLight.intensity = lightBase.lamp * flicker;
        } else {
            lampGlow.material.opacity = 0;
            lampLight.intensity = 0;
        }

        // curtains breathe
        for (const c of curtains) {
            c.g.rotation.z = Math.sin(elapsed * 0.7 + c.ph) * 0.018;
            c.g.rotation.y = c.base + Math.sin(elapsed * 0.45 + c.ph) * 0.02;
        }

        // record spins
        const spin = elapsed * 1.8;
        recordSpin.platter.rotation.y = spin;
        recordSpin.label.rotation.y = spin;
        recordSpin.spindle.rotation.y = spin;
        for (const ring of recordSpin.rings) ring.rotation.z = spin;

        // cat breathing + tail
        const breathe = 1 + Math.sin(elapsed * 1.6) * 0.028;
        catBody.scale.y = 0.82 * breathe;
        catBackHi.position.y = 14.2 + Math.sin(elapsed * 1.6) * 0.35;
        tailPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.12;
        tailPivot.rotation.x = Math.sin(elapsed * 0.7 + 1) * 0.05;
        head.rotation.x = 0.06 + Math.sin(elapsed * 1.6 + 0.4) * 0.02;

        // letter floats just a touch
        letter.rotation.z = 0.14 + Math.sin(elapsed * 1.2) * 0.015;

        // dust motes drift
        const dp = dust.pts.geometry.attributes.position;
        for (let i = 0; i < dust.seeds.length; i += 1) {
            const s = dust.seeds[i];
            dp.setXYZ(
                i,
                s.x + Math.sin(elapsed * 0.25 * s.sp + s.ph) * 14,
                dust.baseY + ((s.y - dust.baseY + elapsed * 2.4 * s.sp) % dust.ySpread),
                s.z + Math.cos(elapsed * 0.2 * s.sp + s.ph) * 10
            );
        }
        dp.needsUpdate = true;
        dust.pts.material.opacity = 0.26 + Math.sin(elapsed * 0.6) * 0.05;

        // steam curls up from the bottle
        const sp = steam.pts.geometry.attributes.position;
        for (let i = 0; i < steam.seeds.length; i += 1) {
            const s = steam.seeds[i];
            const cycle = ((elapsed * 0.32 * s.sp + s.ph) % 1 + 1) % 1;
            sp.setXYZ(
                i,
                s.x + Math.sin(cycle * 5 + s.ph) * (3 + cycle * 7),
                92 + cycle * 26,
                s.z + Math.cos(cycle * 4 + s.ph) * 3
            );
        }
        sp.needsUpdate = true;
        steam.pts.material.opacity = 0.32;

        renderer.render(scene, camera);
    }

    // pause when wrapping tab / scrolling offscreen
    document.addEventListener('visibilitychange', () => {
        visible = !document.hidden;
        last = performance.now();
    });

    // pointer parallax on the nook only
    wrap.addEventListener('pointermove', (e) => {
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

    // 3D lamp hotspot (projected from the shade/glow bounds)
    function setupLampHotspot() {
        let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
        const v = new THREE.Vector3();
        for (const x of [260, 312]) {
            for (const y of [178, 220]) {
                for (const z of [-34, -10]) {
                    v.set(x, y, z).project(camera);
                    const sx = v.x * 0.5 + 0.5;
                    const sy = -v.y * 0.5 + 0.5;
                    minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
                    minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
                }
            }
        }
        const rect = wrap.getBoundingClientRect();
        let left = minX * 100 - 0.8;
        let top = minY * 100 - 0.8;
        let w = (maxX - minX) * 100 + 1.6;
        let h = (maxY - minY) * 100 + 1.6;
        const minW = Math.max(9, (44 / Math.max(1, rect.width)) * 100);
        const minH = Math.max(9, (44 / Math.max(1, rect.height)) * 100);
        if (w < minW) { left -= (minW - w) / 2; w = minW; }
        if (h < minH) { top -= (minH - h) / 2; h = minH; }
        let styleEl = document.getElementById('nook3d-hotspots');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'nook3d-hotspots';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `.softday-nook.nook-3d-ready .nook-lamp { left: ${left.toFixed(2)}%; top: ${top.toFixed(2)}%; width: ${w.toFixed(2)}%; height: ${h.toFixed(2)}%; }`;
    }
    setupLampHotspot();
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(setupLampHotspot).observe(wrap);
    }

    window.addEventListener('nooklamp', (e) => {
        lampOn = e?.detail?.on !== false && !wrap.classList.contains('lamp-off');
        applyTheme(theme);
        if (reduced) renderer.render(scene, camera);
    });

    applyTheme(theme);
    // freeze the static shadow map after one render (cheap + soft)
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    drawSky(0, false);
    renderer.render(scene, camera);

    // visibility (`.nook-3d-ready`) is controlled by softday.js from the shared 2D/3D preference
    if (!reduced) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }

    return { scene, camera, renderer };
}
